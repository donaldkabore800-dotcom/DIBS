const catalogueModel = require('../models/adminCatalogue.model');
const historyModel = require('../models/history.model');
const transactionModel = require('../models/transaction.model');

const parseId = (value) => {
  if (!/^[1-9]\d*$/.test(String(value))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
};

const isRecord = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function parsePage(req, res) {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 50 : Number(req.query.limit);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    res.status(400).json({ message: 'Pagination invalide (page >= 1, limit entre 1 et 100)' });
    return null;
  }
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    res.status(400).json({ message: 'Pagination invalide' });
    return null;
  }
  return { page, limit, offset };
}

function parseText(value, field, max, { required = false, nullable = false } = {}) {
  if (value === undefined) return { valid: true, value };
  if (value === null && nullable) return { valid: true, value: null };
  if (typeof value !== 'string') return { valid: false, message: `${field} doit être une chaîne` };
  const text = value.trim();
  if (required && !text) return { valid: false, message: `${field} est obligatoire` };
  if (text.length > max) return { valid: false, message: `${field} dépasse ${max} caractères` };
  return { valid: true, value: text || (nullable ? null : text) };
}

function parseBoolean(value, field) {
  if (value === true || value === 1) return { valid: true, value: 1 };
  if (value === false || value === 0) return { valid: true, value: 0 };
  return { valid: false, message: `${field} doit être un booléen` };
}

function parseImage(value) {
  const result = parseText(value, 'image', 255, { nullable: true });
  if (!result.valid) return result;
  if (typeof result.value === 'string' && result.value.length === 0) result.value = null;
  return result;
}

function parseDate(value) {
  if (value === undefined || value === null || value === '') return { valid: true, value: null };
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { valid: false, message: 'date_realisation doit être au format AAAA-MM-JJ' };
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return { valid: false, message: 'date_realisation invalide' };
  }
  return { valid: true, value };
}

function invalid(res, result) {
  if (!result.valid) {
    res.status(400).json({ message: result.message });
    return true;
  }
  return false;
}

async function transaction(callback) {
  return transactionModel.withTransaction(callback);
}

async function ensureForeignRow(conn, table, id, label) {
  const row =
    table === 'service'
      ? await catalogueModel.findActiveService(conn, id)
      : table === 'categorie'
        ? await catalogueModel.findActiveCategory(conn, id)
        : null;
  return row ? null : `${label} introuvable ou inactif`;
}

function currentId(req, res) {
  const id = parseId(req.params.id);
  if (!id) res.status(400).json({ message: 'Identifiant invalide' });
  return id;
}

function buildUpdate(body, current, fields) {
  if (!isRecord(body)) {
    return { error: 'Le corps doit être un objet JSON' };
  }
  const updates = {};
  for (const [field, parser] of Object.entries(fields)) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      const parsed = parser(body[field]);
      if (!parsed.valid) return { error: parsed.message };
      updates[field] = parsed.value;
    } else {
      updates[field] = current[field];
    }
  }
  return { updates };
}

async function writeUpdate(conn, { table, idColumn, id, entity, req, updates, oldRow }) {
  const columns = Object.keys(updates);
  const changed = columns.some((column) => updates[column] !== oldRow[column]);
  if (changed) {
    const resource = {
      service: 'services',
      categorie: 'categories',
      tarif: 'tarifs',
      realisation: 'realisations',
    }[table];
    await catalogueModel.update(conn, resource, id, updates);
    await historyModel.create(conn, {
      idAdmin: req.user.id,
      entite: entity,
      idEnregistrement: id,
      action: 'MODIFICATION',
      anciennes: Object.fromEntries(columns.map((column) => [column, oldRow[column]])),
      nouvelles: updates,
      ip: req.ip,
    });
  }
  return changed;
}

async function insertWithHistory(req, { resource, entity, idColumn, historyValues }) {
  return transaction(async (conn) => {
    const id = await catalogueModel.insert(conn, resource, historyValues);
    await historyModel.create(conn, {
      idAdmin: req.user.id,
      entite: entity,
      idEnregistrement: id,
      action: 'CREATION',
      nouvelles: historyValues,
      ip: req.ip,
    });
    return { [idColumn]: id };
  });
}

const serviceFields = {
  nom: (value) => parseText(value, 'nom', 150, { required: true }),
  description: (value) => parseText(value, 'description', 10000, { nullable: true }),
  image: parseImage,
  actif: (value) => parseBoolean(value, 'actif'),
};

const categoryFields = {
  nom: (value) => parseText(value, 'nom', 100, { required: true }),
  description: (value) => parseText(value, 'description', 10000, { nullable: true }),
  actif: (value) => parseBoolean(value, 'actif'),
};

const tariffFields = {
  id_service: (value) => {
    const id = parseId(value);
    return id ? { valid: true, value: id } : { valid: false, message: 'id_service invalide' };
  },
  libelle: (value) => parseText(value, 'libelle', 150, { required: true }),
  description: (value) => parseText(value, 'description', 10000, { nullable: true }),
  prix: (value) => {
    const price = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(price) && price >= 0 && price <= 9999999999.99
      ? { valid: true, value: price.toFixed(2) }
      : { valid: false, message: 'prix doit être un nombre positif valide' };
  },
  devise: (value) => {
    const currency = typeof value === 'string' ? value.trim().toUpperCase() : '';
    return /^[A-Z]{3}$/.test(currency)
      ? { valid: true, value: currency }
      : { valid: false, message: 'devise doit contenir 3 lettres' };
  },
  actif: (value) => parseBoolean(value, 'actif'),
};

const realisationFields = {
  id_service: (value) => {
    const id = parseId(value);
    return id ? { valid: true, value: id } : { valid: false, message: 'id_service invalide' };
  },
  id_categorie: (value) => {
    const id = parseId(value);
    return id ? { valid: true, value: id } : { valid: false, message: 'id_categorie invalide' };
  },
  titre: (value) => parseText(value, 'titre', 150, { required: true }),
  description: (value) => parseText(value, 'description', 10000, { nullable: true }),
  image: parseImage,
  date_realisation: parseDate,
  publiee: (value) => parseBoolean(value, 'publiee'),
};

async function listRows(req, res, resource) {
  const pagination = parsePage(req, res);
  if (!pagination) return;
  const rows = await catalogueModel.list(resource, pagination.limit, pagination.offset);
  res.json({ items: rows, page: pagination.page, limit: pagination.limit });
}

exports.listServices = (req, res) =>
  listRows(req, res, 'services');

exports.createService = async (req, res) => {
  if (!isRecord(req.body)) return res.status(400).json({ message: 'Le corps doit être un objet JSON' });
  const values = {};
  for (const [field, parser] of Object.entries(serviceFields)) {
    if (field === 'actif' && req.body[field] === undefined) {
      values[field] = 1;
      continue;
    }
    const value = req.body[field] === undefined && ['description', 'image'].includes(field)
      ? null
      : req.body[field];
    const parsed = parser(value);
    if (invalid(res, parsed)) return;
    values[field] = parsed.value;
  }
  const created = await insertWithHistory(req, {
    resource: 'services',
    entity: 'service',
    idColumn: 'id_service',
    historyValues: values,
  });
  res.status(201).json({ ...created, ...values });
};

exports.getService = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const service = await catalogueModel.get('services', id);
  if (!service) return res.status(404).json({ message: 'Service introuvable' });
  res.json(service);
};

exports.getCategory = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const category = await catalogueModel.get('categories', id);
  if (!category) return res.status(404).json({ message: 'Catégorie introuvable' });
  res.json(category);
};

exports.updateService = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const service = await catalogueModel.findForUpdate(conn, 'services', id);
    if (!service) return null;
    const result = buildUpdate(req.body, service, serviceFields);
    if (result.error) return result;
    const updates = result.updates;
    await writeUpdate(conn, {
      table: 'service',
      idColumn: 'id_service',
      id,
      entity: 'service',
      req,
      updates,
      oldRow: service,
    });
    return { updates };
  });
  if (result === null) return res.status(404).json({ message: 'Service introuvable' });
  if (result.error) return res.status(400).json({ message: result.error });
  res.json({ id_service: id, ...result.updates });
};

exports.setServiceActive = (active) => async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const service = await catalogueModel.findForUpdate(conn, 'services', id);
    if (!service) return null;
    const oldValue = Number(service.actif);
    if (oldValue !== active) {
      await catalogueModel.setActive(conn, 'services', id, active);
      await historyModel.create(conn, {
        idAdmin: req.user.id,
        entite: 'service',
        idEnregistrement: id,
        action: active ? 'RESTAURATION' : 'ARCHIVAGE',
        anciennes: { actif: oldValue },
        nouvelles: { actif: active },
        ip: req.ip,
      });
    }
    return true;
  });
  if (!result) return res.status(404).json({ message: 'Service introuvable' });
  res.json({ id_service: id, actif: active });
};

exports.listCategories = (req, res) =>
  listRows(req, res, 'categories');

exports.createCategory = async (req, res) => {
  if (!isRecord(req.body)) return res.status(400).json({ message: 'Le corps doit être un objet JSON' });
  const values = {};
  for (const [field, parser] of Object.entries(categoryFields)) {
    if (field === 'actif' && req.body[field] === undefined) {
      values[field] = 1;
      continue;
    }
    const value = req.body[field] === undefined && field === 'description' ? null : req.body[field];
    const parsed = parser(value);
    if (invalid(res, parsed)) return;
    values[field] = parsed.value;
  }
  const created = await insertWithHistory(req, {
    resource: 'categories',
    entity: 'categorie',
    idColumn: 'id_categorie',
    historyValues: values,
  });
  res.status(201).json({ ...created, ...values });
};

exports.updateCategory = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const category = await catalogueModel.findForUpdate(conn, 'categories', id);
    if (!category) return null;
    const result = buildUpdate(req.body, category, categoryFields);
    if (result.error) return result;
    const updates = result.updates;
    await writeUpdate(conn, {
      table: 'categorie',
      idColumn: 'id_categorie',
      id,
      entity: 'categorie',
      req,
      updates,
      oldRow: category,
    });
    return { updates };
  });
  if (result === null) return res.status(404).json({ message: 'Catégorie introuvable' });
  if (result.error) return res.status(400).json({ message: result.error });
  res.json({ id_categorie: id, ...result.updates });
};

exports.setCategoryActive = (active) => async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const category = await catalogueModel.findForUpdate(conn, 'categories', id);
    if (!category) return null;
    const oldValue = Number(category.actif);
    if (oldValue !== active) {
      await catalogueModel.setActive(conn, 'categories', id, active);
      await historyModel.create(conn, {
        idAdmin: req.user.id,
        entite: 'categorie',
        idEnregistrement: id,
        action: active ? 'RESTAURATION' : 'ARCHIVAGE',
        anciennes: { actif: oldValue },
        nouvelles: { actif: active },
        ip: req.ip,
      });
    }
    return true;
  });
  if (!result) return res.status(404).json({ message: 'Catégorie introuvable' });
  res.json({ id_categorie: id, actif: active });
};

exports.listTariffs = (req, res) =>
  listRows(req, res, 'tarifs');

exports.getTariff = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const tariff = await catalogueModel.get('tarifs', id);
  if (!tariff) return res.status(404).json({ message: 'Tarif introuvable' });
  res.json(tariff);
};

exports.createTariff = async (req, res) => {
  if (!isRecord(req.body)) return res.status(400).json({ message: 'Le corps doit être un objet JSON' });
  const values = {};
  for (const [field, parser] of Object.entries(tariffFields)) {
    if (field === 'actif' && req.body[field] === undefined) {
      values[field] = 1;
      continue;
    }
    const value =
      req.body[field] === undefined && field === 'description'
        ? null
        : req.body[field] === undefined && field === 'devise'
          ? 'XOF'
          : req.body[field];
    const parsed = parser(value);
    if (invalid(res, parsed)) return;
    values[field] = parsed.value;
  }
  const created = await transaction(async (conn) => {
    const serviceError = await ensureForeignRow(conn, 'service', values.id_service, 'Service');
    if (serviceError) {
      return { error: serviceError };
    }
    const id = await catalogueModel.insert(conn, 'tarifs', values);
    await historyModel.create(conn, {
      idAdmin: req.user.id,
      entite: 'tarif',
      idEnregistrement: id,
      action: 'CREATION',
      nouvelles: values,
      ip: req.ip,
    });
    return { id_tarif: id };
  });
  if (created.error) return res.status(400).json({ message: created.error });
  res.status(201).json({ ...created, ...values });
};

exports.updateTariff = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const tariff = await catalogueModel.findForUpdate(conn, 'tarifs', id);
    if (!tariff) return null;
    const result = buildUpdate(req.body, tariff, tariffFields);
    if (result.error) return result;
    const updates = result.updates;
    const serviceError = await ensureForeignRow(conn, 'service', updates.id_service, 'Service');
    if (serviceError) {
      return { error: serviceError };
    }
    await writeUpdate(conn, {
      table: 'tarif',
      idColumn: 'id_tarif',
      id,
      entity: 'tarif',
      req,
      updates,
      oldRow: tariff,
    });
    return { updates };
  });
  if (result === null) return res.status(404).json({ message: 'Tarif introuvable' });
  if (result.error) return res.status(400).json({ message: result.error });
  res.json({ id_tarif: id, ...result.updates });
};

exports.setTariffActive = (active) => async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const tariff = await catalogueModel.findForUpdate(conn, 'tarifs', id);
    if (!tariff) return null;
    const oldValue = Number(tariff.actif);
    if (oldValue !== active) {
      await catalogueModel.setActive(conn, 'tarifs', id, active);
      await historyModel.create(conn, {
        idAdmin: req.user.id,
        entite: 'tarif',
        idEnregistrement: id,
        action: active ? 'RESTAURATION' : 'ARCHIVAGE',
        anciennes: { actif: oldValue },
        nouvelles: { actif: active },
        ip: req.ip,
      });
    }
    return true;
  });
  if (!result) return res.status(404).json({ message: 'Tarif introuvable' });
  res.json({ id_tarif: id, actif: active });
};

exports.listRealisations = (req, res) =>
  listRows(req, res, 'realisations');

exports.getRealisation = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const realisation = await catalogueModel.get('realisations', id);
  if (!realisation) return res.status(404).json({ message: 'Réalisation introuvable' });
  res.json(realisation);
};

exports.createRealisation = async (req, res) => {
  if (!isRecord(req.body)) return res.status(400).json({ message: 'Le corps doit être un objet JSON' });
  const values = {};
  for (const [field, parser] of Object.entries(realisationFields)) {
    if (field === 'publiee' && req.body[field] === undefined) {
      values[field] = 0;
      continue;
    }
    const value =
      req.body[field] === undefined && ['description', 'image', 'date_realisation'].includes(field)
        ? null
        : req.body[field];
    const parsed = parser(value);
    if (invalid(res, parsed)) return;
    values[field] = parsed.value;
  }
  const created = await transaction(async (conn) => {
    const [service, category] = await Promise.all([
      catalogueModel.findActiveService(conn, values.id_service),
      catalogueModel.findActiveCategory(conn, values.id_categorie),
    ]);
    if (!service || !category) {
      return { error: 'Service ou catégorie introuvable ou inactif' };
    }
    const id = await catalogueModel.insert(conn, 'realisations', values);
    await historyModel.create(conn, {
      idAdmin: req.user.id,
      entite: 'realisation',
      idEnregistrement: id,
      action: 'CREATION',
      nouvelles: { ...values, archivee: 0 },
      ip: req.ip,
    });
    return { id_realisation: id };
  });
  if (created.error) return res.status(400).json({ message: created.error });
  res.status(201).json({ ...created, ...values, archivee: 0 });
};

exports.updateRealisation = async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const realisation = await catalogueModel.findForUpdate(conn, 'realisations', id);
    if (!realisation) return null;
    const result = buildUpdate(req.body, realisation, realisationFields);
    if (result.error) return result;
    const updates = result.updates;
    const [service, category] = await Promise.all([
      catalogueModel.findActiveService(conn, updates.id_service),
      catalogueModel.findActiveCategory(conn, updates.id_categorie),
    ]);
    if (!service || !category) {
      return { error: 'Service ou catégorie introuvable ou inactif' };
    }
    await writeUpdate(conn, {
      table: 'realisation',
      idColumn: 'id_realisation',
      id,
      entity: 'realisation',
      req,
      updates,
      oldRow: realisation,
    });
    return { updates };
  });
  if (result === null) return res.status(404).json({ message: 'Réalisation introuvable' });
  if (result.error) return res.status(400).json({ message: result.error });
  res.json({ id_realisation: id, ...result.updates });
};

exports.setRealisationArchived = (archived) => async (req, res) => {
  const id = currentId(req, res);
  if (!id) return;
  const result = await transaction(async (conn) => {
    const realisation = await catalogueModel.findForUpdate(conn, 'realisations', id);
    if (!realisation) return null;
    const oldValue = Number(realisation.archivee);
    if (oldValue !== archived) {
      await catalogueModel.setRealisationArchived(conn, id, archived);
      await historyModel.create(conn, {
        idAdmin: req.user.id,
        entite: 'realisation',
        idEnregistrement: id,
        action: archived ? 'ARCHIVAGE' : 'RESTAURATION',
        anciennes: { archivee: oldValue },
        nouvelles: { archivee: archived },
        ip: req.ip,
      });
    }
    return true;
  });
  if (!result) return res.status(404).json({ message: 'Réalisation introuvable' });
  res.json({ id_realisation: id, archivee: archived });
};
