const pool = require('../config/db');

const resources = {
  services: {
    table: 'service',
    idColumn: 'id_service',
    fields: ['nom', 'description', 'image', 'actif'],
    listSql:
      'SELECT id_service, nom, description, image, actif, date_creation FROM service ORDER BY id_service',
    getSql: 'SELECT * FROM service WHERE id_service = ?',
  },
  categories: {
    table: 'categorie',
    idColumn: 'id_categorie',
    fields: ['nom', 'description', 'actif'],
    listSql: 'SELECT id_categorie, nom, description, actif FROM categorie ORDER BY nom',
    getSql: 'SELECT * FROM categorie WHERE id_categorie = ?',
  },
  tarifs: {
    table: 'tarif',
    idColumn: 'id_tarif',
    fields: ['id_service', 'libelle', 'description', 'prix', 'devise', 'actif'],
    listSql: `SELECT t.id_tarif, t.id_service, t.libelle, t.description, t.prix, t.devise, t.actif,
                     s.nom AS service
              FROM tarif t JOIN service s ON s.id_service = t.id_service
              ORDER BY t.id_tarif`,
    getSql: `SELECT t.id_tarif, t.id_service, t.libelle, t.description, t.prix, t.devise, t.actif,
                    s.nom AS service
             FROM tarif t JOIN service s ON s.id_service = t.id_service
             WHERE t.id_tarif = ?`,
  },
  realisations: {
    table: 'realisation',
    idColumn: 'id_realisation',
    fields: [
      'id_service',
      'id_categorie',
      'titre',
      'description',
      'image',
      'date_realisation',
      'publiee',
    ],
    listSql: `SELECT id_realisation, id_service, id_categorie, titre, description,
                     image, date_realisation, publiee, archivee
              FROM realisation ORDER BY id_realisation`,
    getSql: `SELECT r.*, s.nom AS service, c.nom AS categorie
             FROM realisation r
             JOIN service s ON s.id_service = r.id_service
             JOIN categorie c ON c.id_categorie = r.id_categorie
             WHERE r.id_realisation = ?`,
  },
};

function getResource(name) {
  const resource = resources[name];
  if (!resource) throw new Error('Ressource catalogue non prise en charge');
  return resource;
}

exports.list = async (name, limit, offset) => {
  const resource = getResource(name);
  const [rows] = await pool.query(`${resource.listSql} LIMIT ? OFFSET ?`, [limit, offset]);
  return rows;
};

exports.get = async (name, id) => {
  const resource = getResource(name);
  const [rows] = await pool.query(resource.getSql, [id]);
  return rows[0] || null;
};

exports.findForUpdate = async (connection, name, id) => {
  const resource = getResource(name);
  const [rows] = await connection.query(
    `SELECT * FROM ${resource.table} WHERE ${resource.idColumn} = ? FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
};

exports.insert = async (connection, name, values) => {
  const resource = getResource(name);
  const columns = resource.fields;
  const [result] = await connection.query(
    `INSERT INTO ${resource.table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    columns.map((column) => values[column])
  );
  return result.insertId;
};

exports.update = async (connection, name, id, values) => {
  const resource = getResource(name);
  const columns = resource.fields.filter((field) =>
    Object.prototype.hasOwnProperty.call(values, field)
  );
  if (!columns.length) return;
  await connection.query(
    `UPDATE ${resource.table} SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE ${resource.idColumn} = ?`,
    [...columns.map((column) => values[column]), id]
  );
};

exports.setActive = async (connection, name, id, active) => {
  const resource = getResource(name);
  if (!['services', 'categories', 'tarifs'].includes(name)) {
    throw new Error('Archivage actif non pris en charge pour cette ressource');
  }
  const [result] = await connection.query(
    `UPDATE ${resource.table} SET actif = ? WHERE ${resource.idColumn} = ?`,
    [active, id]
  );
  return result.affectedRows > 0;
};

exports.setRealisationArchived = async (connection, id, archived) => {
  const [result] = await connection.query(
    'UPDATE realisation SET archivee = ?, publiee = IF(?, 0, publiee) WHERE id_realisation = ?',
    [archived, archived, id]
  );
  return result.affectedRows > 0;
};

exports.findActiveService = async (connection, id) => {
  const [rows] = await connection.query(
    'SELECT id_service FROM service WHERE id_service = ? AND actif = 1 FOR UPDATE',
    [id]
  );
  return rows[0] || null;
};

exports.findActiveCategory = async (connection, id) => {
  const [rows] = await connection.query(
    'SELECT id_categorie FROM categorie WHERE id_categorie = ? AND actif = 1 FOR UPDATE',
    [id]
  );
  return rows[0] || null;
};
