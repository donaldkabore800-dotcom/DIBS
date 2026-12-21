const router = require('express').Router();
const ctrl = require('../controllers/demande.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('client'));

router.post('/', ctrl.create);
router.get('/mes-demandes', ctrl.mine);
router.get('/:id', ctrl.getMine);

module.exports = router;