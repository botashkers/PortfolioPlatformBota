const mongoose = require('mongoose');

// Адрес базы берётся только из .env, чтобы пароль не попадал в код
const connectDB = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error('Не задана переменная MONGO_URI. Скопируйте .env.example в .env и заполните его.');
    }
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB успешно подключен');
};

module.exports = connectDB;
