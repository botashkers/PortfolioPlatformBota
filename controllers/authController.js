const User = require('../models/user');
const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

// Отправка приветственного письма. Работает, если в .env заданы EMAIL_USER и EMAIL_PASS
// и имя пользователя похоже на email.
const sendWelcomeEmail = async (to, firstName) => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !to.includes('@')) return;

    try {
        const transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        });
        await transporter.sendMail({
            from: `"Платформа портфолио" <${process.env.EMAIL_USER}>`,
            to,
            subject: 'Добро пожаловать на платформу портфолио!',
            text: `Здравствуйте, ${firstName || to}! Добро пожаловать на платформу.`,
        });
    } catch (error) {
        console.error('Ошибка отправки письма:', error.message);
    }
};

// Новая сессия при входе, чтобы старый идентификатор нельзя было использовать повторно
const startSession = (req, user) =>
    new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err) return reject(err);
            req.session.user = { id: user._id.toString(), role: user.role };
            resolve();
        });
    });

// Регистрация пользователя
exports.register = async (req, res) => {
    try {
        const { username, password, firstName, lastName, age, gender } = req.body;
        if (typeof username !== 'string' || typeof password !== 'string' || username.length < 3 || !password) {
            return res.status(400).send('Укажите имя пользователя (от 3 символов) и пароль');
        }
        if (await User.findOne({ username })) {
            return res.status(409).send('Такой пользователь уже существует');
        }

        const user = new User({
            username,
            password: await bcrypt.hash(password, 10),
            firstName,
            lastName,
            age: age || undefined,
            gender,
        });
        await user.save();

        await startSession(req, user);
        sendWelcomeEmail(username, firstName);
        res.redirect('/auth/2fa');
    } catch (err) {
        console.error('Ошибка регистрации:', err.message);
        res.status(500).send('Ошибка регистрации');
    }
};

// Логин пользователя
exports.login = async (req, res) => {
    try {
        const { username, password, twoFactorAuth } = req.body;
        if (typeof username !== 'string' || typeof password !== 'string') {
            return res.status(400).send('Укажите имя пользователя и пароль');
        }

        const user = await User.findOne({ username });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).send('Неверное имя пользователя или пароль');
        }

        if (user.twoFactorAuth) {
            const verified = speakeasy.totp.verify({
                secret: user.twoFactorAuth,
                encoding: 'base32',
                token: String(twoFactorAuth || ''),
            });
            if (!verified) return res.status(401).send('Неверный 2FA код');
        }

        await startSession(req, user);
        res.redirect('/portfolio');
    } catch (err) {
        console.error('Ошибка входа:', err.message);
        res.status(500).send('Ошибка входа');
    }
};

// Выход
exports.logout = (req, res) => {
    req.session.destroy(() => res.redirect('/'));
};

// Генерация QR-кода. 2FA включится только после проверки первого кода
exports.generate2FA = async (req, res) => {
    try {
        const secret = speakeasy.generateSecret({ name: 'PortfolioPlatform' });
        req.session.pending2FA = secret.base32;

        const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);
        res.render('qrcode', { qrCodeUrl });
    } catch (err) {
        console.error('Ошибка генерации 2FA:', err.message);
        res.status(500).send('Ошибка генерации 2FA');
    }
};

// Проверка первого кода и включение 2FA
exports.confirm2FA = async (req, res) => {
    try {
        const secret = req.session.pending2FA;
        if (!secret) return res.redirect('/auth/2fa');

        const verified = speakeasy.totp.verify({
            secret,
            encoding: 'base32',
            token: String(req.body.token || ''),
        });
        if (!verified) return res.status(400).send('Неверный код. Вернитесь назад и попробуйте ещё раз');

        await User.findByIdAndUpdate(req.session.user.id, { twoFactorAuth: secret });
        delete req.session.pending2FA;
        res.redirect('/portfolio');
    } catch (err) {
        console.error('Ошибка включения 2FA:', err.message);
        res.status(500).send('Ошибка включения 2FA');
    }
};
