const pool = require('../config/db');

exports.listDemandes = async (statut) => {
  let sql = `SELECT d.id_demande, d.description, d.statut, d.prix_applique, d.devise, d.date_creation,
                    c.id_client, c.nom AS client_nom, c.prenom AS client_prenom, c.email AS client_email,
                    s.nom AS service, t.libelle AS tarif
             FROM demande d
             JOIN client c ON c.id_client = d.id_client
             JOIN service s ON s.id_service = d.id_service
             JOIN tarif t ON t.id_tarif = d.id_tarif`;
  const params = [];
  if (statut) {
    sql += ' WHERE d.statut = ?';
    params.push(statut);
  }
  const [rows] = await pool.query(`${sql} ORDER BY d.date_creation DESC`, params);
  return rows;
};

exports.getDemande = async (id) => {
  const [rows] = await pool.query(
    `SELECT d.*, c.nom AS client_nom, c.prenom AS client_prenom,
            c.email AS client_email, c.telephone AS client_telephone,
            s.nom AS service, t.libelle AS tarif
     FROM demande d
     JOIN client c ON c.id_client = d.id_client
     JOIN service s ON s.id_service = d.id_service
     JOIN tarif t ON t.id_tarif = d.id_tarif
     WHERE d.id_demande = ?`,
    [id]
  );
  return rows[0] || null;
};

exports.listMessages = async (statut) => {
  let sql = `SELECT id_message, id_client, nom_expediteur, email, telephone, sujet, contenu, statut, date_envoi
             FROM message`;
  const params = [];
  if (statut) {
    sql += ' WHERE statut = ?';
    params.push(statut);
  }
  const [rows] = await pool.query(`${sql} ORDER BY date_envoi DESC`, params);
  return rows;
};

exports.getMessage = async (id) => {
  const [rows] = await pool.query('SELECT * FROM message WHERE id_message = ?', [id]);
  return rows[0] || null;
};

const statusTables = {
  demande: { table: 'demande', idColumn: 'id_demande' },
  message: { table: 'message', idColumn: 'id_message' },
};

exports.findStatusForUpdate = async (connection, entity, id) => {
  const target = statusTables[entity];
  if (!target) throw new Error('Entité de statut non prise en charge');
  const [rows] = await connection.query(
    `SELECT statut FROM ${target.table} WHERE ${target.idColumn} = ? FOR UPDATE`,
    [id]
  );
  return rows[0] || null;
};

exports.updateStatus = async (connection, entity, id, statut) => {
  const target = statusTables[entity];
  if (!target) throw new Error('Entité de statut non prise en charge');
  await connection.query(
    `UPDATE ${target.table} SET statut = ? WHERE ${target.idColumn} = ?`,
    [statut, id]
  );
};
