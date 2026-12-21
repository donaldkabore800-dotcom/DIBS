const pool = require('../config/db');

exports.findActiveTariff = async (tariffId, serviceId) => {
  const [rows] = await pool.query(
    `SELECT t.prix, t.devise
     FROM tarif t
     JOIN service s ON s.id_service = t.id_service
     WHERE t.id_tarif = ? AND t.id_service = ? AND t.actif = 1 AND s.actif = 1`,
    [tariffId, serviceId]
  );
  return rows[0] || null;
};

exports.create = async ({ clientId, serviceId, tariffId, description, price, currency }) => {
  const [result] = await pool.query(
    `INSERT INTO demande (id_client, id_service, id_tarif, description, prix_applique, devise)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [clientId, serviceId, tariffId, description, price, currency]
  );
  return result.insertId;
};

exports.listForClient = async (clientId) => {
  const [rows] = await pool.query(
    `SELECT d.id_demande, d.description, d.statut, d.prix_applique, d.devise,
            d.date_creation, s.nom AS service, t.libelle AS tarif
     FROM demande d
     JOIN service s ON s.id_service = d.id_service
     JOIN tarif t ON t.id_tarif = d.id_tarif
     WHERE d.id_client = ?
     ORDER BY d.date_creation DESC`,
    [clientId]
  );
  return rows;
};

exports.findForClient = async (id, clientId) => {
  const [rows] = await pool.query(
    `SELECT d.*, s.nom AS service, t.libelle AS tarif
     FROM demande d
     JOIN service s ON s.id_service = d.id_service
     JOIN tarif t ON t.id_tarif = d.id_tarif
     WHERE d.id_demande = ? AND d.id_client = ?`,
    [id, clientId]
  );
  return rows[0] || null;
};
