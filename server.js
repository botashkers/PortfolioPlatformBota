const dotenv = require('dotenv');
dotenv.config(); // Загрузка переменных из .env

const express = require('express');
const session = require('express-session');

const connectDB = require('./config/db');
const portfolioRoutes = require('./routes/portfolio');
const authRoutes = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
    console.error('Не задана переменная SESSION_SECRET. Скопируйте .env.example в .env и заполните его.');
    process.exit(1);
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');

// Session setup
app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: { httpOnly: true, sameSite: 'lax' },
    })
);

// Routes
app.use('/auth', authRoutes);
app.use('/portfolio', portfolioRoutes);
app.use('/', require('./routes/index')); // Главная страница

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Сервер запущен на http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error('Ошибка подключения к MongoDB:', error.message);
        process.exit(1);
    });
