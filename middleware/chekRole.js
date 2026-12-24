const User = require('../models/user');

// Пускает дальше только пользователей с одной из указанных ролей
const requireRole = (...roles) => async (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/login');
    }

    try {
        const user = await User.findById(req.session.user.id);
        if (!user || !roles.includes(user.role)) {
            return res.status(403).send('Доступ запрещен');
        }
        next();
    } catch (err) {
        console.error('Ошибка проверки роли:', err.message);
        res.status(500).send('Ошибка сервера');
    }
};

exports.isAuthenticated = (req, res, next) => {
    if (!req.session.user) return res.redirect('/auth/login');
    next();
};

exports.isAdmin = requireRole('admin');
exports.isEditorOrAdmin = requireRole('admin', 'editor');
