
const adminModel = require('../models/admin.model');
const historyModel = require('../models/history.model');
const transactionModel = require('../models/transaction.model');

const STATUTS_DEMANDE = ['En attente', 'En cours de traitement', 'Acceptée', 'Refusée', 'Terminée'];
const STATUTS_MESSAGE = ['Non lu', 'Lu', 'Traité'];

const parseId = (value) => {
  if (!/^[1-9]\d*$/.test(String(value))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
};

// Change le statut d'une ligne et écrit l'historique dans la même transaction.
// table et colId viennent du code (jamais de l'utilisateur).
async function changerStatut({ entity, id, statut, req }) {
  return transactionModel.withTransaction(async (connection) => {
    const row = await adminModel.findStatusForUpdate(connection, entity, id);
    if (!row) return null;

    const ancien = row.statut;
    if (ancien !== statut) {
      await adminModel.updateStatus(connection, entity, id, statut);
      await historyModel.create(connection, {
        idAdmin: req.user.id,
        entite: entity,
        idEnregistrement: id,
        action: 'MODIFICATION',
        anciennes: { statut: ancien },
        nouvelles: { statut },
        ip: req.ip,
      });
    }
    return { ancien, nouveau: statut };
  });
}

/* ---------- Demandes ---------- */

exports.listDemandes = async (req, res) => {
  let statut;
  if (req.query.statut) {
    if (!STATUTS_DEMANDE.includes(req.query.statut)) {
      return res.status(400).json({ message: `Statut invalide. Valeurs : ${STATUTS_DEMANDE.join(', ')}` });
    }
    statut = req.query.statut;
  }
  res.json(await adminModel.listDemandes(statut));
};

exports.getDemande = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Identifiant invalide' });

  const demande = await adminModel.getDemande(id);
  if (!demande) return res.status(404).json({ message: 'Demande introuvable' });
  res.json(demande);
};

exports.updateStatutDemande = async (req, res) => {
  const id = parseId(req.params.id);
  const { statut } = req.body || {};
  if (!id) return res.status(400).json({ message: 'Identifiant invalide' });
  if (!STATUTS_DEMANDE.includes(statut)) {
    return res.status(400).json({ message: `Statut invalide. Valeurs : ${STATUTS_DEMANDE.join(', ')}` });
  }

  const result = await changerStatut({
    entity: 'demande',
    id,
    statut,
    req,
  });
  if (!result) return res.status(404).json({ message: 'Demande introuvable' });

  res.json({ id_demande: id, statut });
};

/* ---------- Messages ---------- */

exports.listMessages = async (req, res) => {
  let statut;
  if (req.query.statut) {
    if (!STATUTS_MESSAGE.includes(req.query.statut)) {
      return res.status(400).json({ message: `Statut invalide. Valeurs : ${STATUTS_MESSAGE.join(', ')}` });
    }
    statut = req.query.statut;
  }
  res.json(await adminModel.listMessages(statut));
};

exports.getMessage = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: 'Identifiant invalide' });

  const message = await adminModel.getMessage(id);
  if (!message) return res.status(404).json({ message: 'Message introuvable' });
  res.json(message);
};

exports.updateStatutMessage = async (req, res) => {
  const id = parseId(req.params.id);
  const { statut } = req.body || {};
  if (!id) return res.status(400).json({ message: 'Identifiant invalide' });
  if (!STATUTS_MESSAGE.includes(statut)) {
    return res.status(400).json({ message: `Statut invalide. Valeurs : ${STATUTS_MESSAGE.join(', ')}` });
  }

  const result = await changerStatut({
    entity: 'message',
    id,
    statut,
    req,
  });
  if (!result) return res.status(404).json({ message: 'Message introuvable' });

  res.json({ id_message: id, statut });
};

exports.listHistorique = async (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 50 : Number(req.query.limit);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return res.status(400).json({ message: 'Pagination invalide (page >= 1, limit entre 1 et 100)' });
  }

  const filters = [];
  const params = [];
  if (req.query.entite !== undefined) {
    if (typeof req.query.entite !== 'string' || !req.query.entite.trim() || req.query.entite.length > 100) {
      return res.status(400).json({ message: 'Filtre entite invalide' });
    }
    filters.push('h.entite = ?');
    params.push(req.query.entite.trim());
  }
  if (req.query.action !== undefined) {
    const actions = ['CREATION', 'MODIFICATION', 'ARCHIVAGE', 'RESTAURATION'];
    if (!actions.includes(req.query.action)) {
      return res.status(400).json({ message: 'Filtre action invalide' });
    }
    filters.push('h.action = ?');
    params.push(req.query.action);
  }
  for (const [parameter, column] of [
    ['id_admin', 'h.id_admin'],
    ['id_enregistrement', 'h.id_enregistrement'],
  ]) {
    if (req.query[parameter] !== undefined) {
      const value = Number(req.query[parameter]);
      if (!Number.isSafeInteger(value) || value < 1) {
        return res.status(400).json({ message: `Filtre ${parameter} invalide` });
      }
      filters.push(`${column} = ?`);
      params.push(value);
    }
  }

  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    return res.status(400).json({ message: 'Pagination invalide' });
  }
  const rows = await historyModel.list({ filters, params, limit, offset });
  res.json({ items: rows, page, limit });
};