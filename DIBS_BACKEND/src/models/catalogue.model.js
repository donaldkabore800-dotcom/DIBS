const pool = require('../config/db');

exports.listServices = async () => {
  const [rows] = await pool.query(
    'SELECT id_service, nom, description, image FROM service WHERE actif = 1 ORDER BY id_service'
  );
  return rows;
};

exports.listActiveTariffs = async () => {
  const [rows] = await pool.query(
    'SELECT id_tarif, id_service, libelle, description, prix, devise FROM tarif WHERE actif = 1 ORDER BY prix'
  );
  return rows;
};

exports.getService = async (id) => {
  const [rows] = await pool.query(
    'SELECT id_service, nom, description, image FROM service WHERE id_service = ? AND actif = 1',
    [id]
  );
  return rows[0] || null;
};

exports.listTariffsForService = async (id) => {
  const [rows] = await pool.query(
    'SELECT id_tarif, libelle, description, prix, devise FROM tarif WHERE id_service = ? AND actif = 1 ORDER BY prix',
    [id]
  );
  return rows;
};

exports.listCategories = async () => {
  const [rows] = await pool.query(
    'SELECT id_categorie, nom, description FROM categorie WHERE actif = 1 ORDER BY nom'
  );
  return rows;
};

exports.listRealisations = async ({ categoryId } = {}) => {
  const params = [];
  let sql = `SELECT r.id_realisation, r.titre, r.description, r.image, r.date_realisation,
                    r.id_service, r.id_categorie, c.nom AS categorie
             FROM realisation r
             JOIN categorie c ON c.id_categorie = r.id_categorie
             JOIN service s ON s.id_service = r.id_service
             WHERE r.publiee = 1 AND r.archivee = 0 AND c.actif = 1 AND s.actif = 1`;
  if (categoryId !== undefined) {
    sql += ' AND r.id_categorie = ?';
    params.push(categoryId);
  }
  const [rows] = await pool.query(`${sql} ORDER BY r.date_realisation DESC`, params);
  return rows;
};
