const PortfolioItem = require('../models/PortfolioItem');

// Строка со ссылками через запятую -> массив
const parseImages = (images) =>
    String(images || '').split(',').map((img) => img.trim()).filter(Boolean);

// Получить все элементы портфолио для страницы портфолио
exports.getAllItems = async (req, res) => {
    try {
        const items = await PortfolioItem.find();
        res.render('portfolio', {
            items,
            user: req.session.user || null, // Передача текущего пользователя (если он существует)
        });
    } catch (error) {
        console.error('Ошибка получения элементов портфолио:', error.message || error);
        res.status(500).send('Ошибка сервера');
    }
};

// Получить все элементы портфолио для главной страницы
exports.getAllItemsForHomePage = async (req, res) => {
    try {
        const items = await PortfolioItem.find();
        res.render('index', {
            title: 'Главная страница',
            items,
            user: req.session.user || null, // Передача текущего пользователя
        });
    } catch (error) {
        console.error('Ошибка получения элементов для главной страницы:', error.message || error);
        res.status(500).send('Ошибка сервера');
    }
};

// Добавить новый элемент в портфолио
exports.addItem = async (req, res) => {
    try {
        const { title, description, images } = req.body;
        const newItem = new PortfolioItem({
            title,
            description,
            images: parseImages(images),
        });
        await newItem.save();
        res.redirect('/portfolio');
    } catch (error) {
        console.error('Ошибка при добавлении нового элемента:', error.message || error);
        res.status(500).send('Ошибка при добавлении');
    }
};

// Форма редактирования
exports.showEditForm = async (req, res) => {
    try {
        const item = await PortfolioItem.findById(req.params.id);
        if (!item) return res.status(404).send('Элемент не найден');
        res.render('edit', { item });
    } catch (error) {
        console.error('Ошибка открытия элемента:', error.message || error);
        res.status(500).send('Ошибка сервера');
    }
};

// Сохранить изменения элемента
exports.updateItem = async (req, res) => {
    try {
        const { title, description, images } = req.body;
        const item = await PortfolioItem.findByIdAndUpdate(
            req.params.id,
            { title, description, images: parseImages(images), updatedAt: new Date() },
            { runValidators: true }
        );
        if (!item) return res.status(404).send('Элемент не найден');
        res.redirect('/portfolio');
    } catch (error) {
        console.error('Ошибка при изменении элемента:', error.message || error);
        res.status(500).send('Ошибка при изменении');
    }
};

// Удалить элемент из портфолио
exports.deleteItem = async (req, res) => {
    try {
        const { id } = req.params;
        await PortfolioItem.findByIdAndDelete(id);
        res.redirect('/portfolio');
    } catch (error) {
        console.error('Ошибка при удалении элемента:', error.message || error);
        res.status(500).send('Ошибка при удалении');
    }
};
