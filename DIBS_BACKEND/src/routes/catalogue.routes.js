const router = require('express').Router();
const ctrl = require('../controllers/catalogue.controller');

router.get('/services', ctrl.listServices);
router.get('/services/:id', ctrl.getService);
router.get('/categories', ctrl.listCategories);
router.get('/realisations', ctrl.listRealisations);

module.exports = router;