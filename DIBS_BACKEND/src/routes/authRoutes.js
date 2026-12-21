const router = require('express').Router();
const ctrl = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { authRateLimit } = require('../middlewares/rateLimit');

router.post('/register', authRateLimit, ctrl.register);
router.post('/login', authRateLimit, ctrl.login);
router.post('/admin/login', authRateLimit, ctrl.adminLogin);
router.post('/google', authRateLimit, ctrl.googleLogin);
router.get('/me', authenticate, ctrl.me);

module.exports = router;