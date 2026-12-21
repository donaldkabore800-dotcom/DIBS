const router = require('express').Router();
const ctrl = require('../controllers/admin.controller');
const catalogueCtrl = require('../controllers/adminCatalogue.controller');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('admin'));

router.get('/demandes', ctrl.listDemandes);
router.get('/demandes/:id', ctrl.getDemande);
router.patch('/demandes/:id/statut', ctrl.updateStatutDemande);

router.get('/messages', ctrl.listMessages);
router.get('/messages/:id', ctrl.getMessage);
router.patch('/messages/:id/statut', ctrl.updateStatutMessage);

router.get('/historique', ctrl.listHistorique);

router.get('/catalogue/services', catalogueCtrl.listServices);
router.post('/catalogue/services', catalogueCtrl.createService);
router.get('/catalogue/services/:id', catalogueCtrl.getService);
router.patch('/catalogue/services/:id', catalogueCtrl.updateService);
router.patch('/catalogue/services/:id/archive', catalogueCtrl.setServiceActive(0));
router.patch('/catalogue/services/:id/restore', catalogueCtrl.setServiceActive(1));

router.get('/catalogue/tarifs', catalogueCtrl.listTariffs);
router.post('/catalogue/tarifs', catalogueCtrl.createTariff);
router.get('/catalogue/tarifs/:id', catalogueCtrl.getTariff);
router.patch('/catalogue/tarifs/:id', catalogueCtrl.updateTariff);
router.patch('/catalogue/tarifs/:id/archive', catalogueCtrl.setTariffActive(0));
router.patch('/catalogue/tarifs/:id/restore', catalogueCtrl.setTariffActive(1));

router.get('/catalogue/categories', catalogueCtrl.listCategories);
router.post('/catalogue/categories', catalogueCtrl.createCategory);
router.get('/catalogue/categories/:id', catalogueCtrl.getCategory);
router.patch('/catalogue/categories/:id', catalogueCtrl.updateCategory);
router.patch('/catalogue/categories/:id/archive', catalogueCtrl.setCategoryActive(0));
router.patch('/catalogue/categories/:id/restore', catalogueCtrl.setCategoryActive(1));

router.get('/catalogue/realisations', catalogueCtrl.listRealisations);
router.post('/catalogue/realisations', catalogueCtrl.createRealisation);
router.get('/catalogue/realisations/:id', catalogueCtrl.getRealisation);
router.patch('/catalogue/realisations/:id', catalogueCtrl.updateRealisation);
router.patch('/catalogue/realisations/:id/archive', catalogueCtrl.setRealisationArchived(1));
router.patch('/catalogue/realisations/:id/restore', catalogueCtrl.setRealisationArchived(0));

module.exports = router;