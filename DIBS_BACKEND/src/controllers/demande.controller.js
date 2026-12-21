const demandeModel = require('../models/demande.model');

const parseId = (value) => {
  if (!/^[1-9]\d*$/.test(String(value))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
};

exports.create = async (req, res) => {
  const { id_service, id_tarif, description } = req.body || {};
  const serviceId = parseId(id_service);
  const tariffId = parseId(id_tarif);
  if (
    !serviceId ||
    !tariffId ||
    typeof description !== 'string' ||
    !description.trim() ||
    description.trim().length > 10000
  ) {
    return res.status(400).json({ message: 'Service, tarif et description sont obligatoires' });
  }

  const tariff = await demandeModel.findActiveTariff(tariffId, serviceId);
  if (!tariff) return res.status(400).json({ message: 'Service ou tarif invalide' });

  const id = await demandeModel.create({
    clientId: req.user.id,
    serviceId,
    tariffId,
    description: description.trim(),
    price: tariff.prix,
    currency: tariff.devise,
  });

  res.status(201).json({ id_demande: id, statut: 'En attente' });
};

exports.mine = async (req, res) => {
  res.json(await demandeModel.listForClient(req.user.id));
};

exports.getMine = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Identifiant invalide' });
  const demande = await demandeModel.findForClient(id, req.user.id);
  if (!demande) return res.status(404).json({ message: 'Demande introuvable' });
  res.json(demande);
};