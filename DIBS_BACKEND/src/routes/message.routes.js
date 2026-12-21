const router = require('express').Router();
const ctrl = require('../controllers/message.controller');
const { optionalAuthenticate } = require('../middlewares/auth');
const { publicFormRateLimit } = require('../middlewares/rateLimit');

router.post('/', publicFormRateLimit, optionalAuthenticate, ctrl.create);

module.exports = router;