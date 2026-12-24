const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { isAuthenticated } = require('../middleware/chekRole');

router.get('/register', (req, res) => res.render('register', { title: 'Регистрация' }));
router.post('/register', authController.register);

router.get('/login', (req, res) => res.render('login', { title: 'Вход' }));
router.post('/login', authController.login);
router.post('/logout', authController.logout);

router.get('/2fa', isAuthenticated, (req, res) => res.render('2fa'));
router.post('/2fa', isAuthenticated, authController.generate2FA);
router.post('/2fa/confirm', isAuthenticated, authController.confirm2FA);

module.exports = router;
