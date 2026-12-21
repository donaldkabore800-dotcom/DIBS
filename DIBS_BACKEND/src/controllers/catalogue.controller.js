const catalogueModel = require('../models/catalogue.model');

exports.listServices = async (req, res) => {
  const [services, tarifs] = await Promise.all([
    catalogueModel.listServices(),
    catalogueModel.listActiveTariffs(),
  ]);

  res.json(
    services.map((s) => ({
      ...s,
      tarifs: tarifs.filter((t) => t.id_service === s.id_service),
    }))
  );
};

exports.getService = async (req, res) => {
  const service = await catalogueModel.getService(req.params.id);
  if (!service) return res.status(404).json({ message: 'Service introuvable' });

  const tarifs = await catalogueModel.listTariffsForService(req.params.id);
  res.json({ ...service, tarifs });
};

exports.listCategories = async (req, res) => {
  res.json(await catalogueModel.listCategories());
};

exports.listRealisations = async (req, res) => {
  const categoryId = req.query.categorie;
  res.json(await catalogueModel.listRealisations(
    categoryId === undefined ? {} : { categoryId }
  ));
};