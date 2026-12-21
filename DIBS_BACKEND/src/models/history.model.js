const pool = require('../config/db');

exports.create = async (connection, {
  idAdmin,
  entite,
  idEnregistrement,
  action,
  anciennes,
  nouvelles,
  ip,
}) =>
  connection.query(
    `INSERT INTO historique_modification
       (id_admin, entite, id_enregistrement, action, anciennes_valeurs, nouvelles_valeurs, adresse_ip)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      idAdmin,
      entite,
      idEnregistrement,
      action,
      anciennes ? JSON.stringify(anciennes) : null,
      nouvelles ? JSON.stringify(nouvelles) : null,
      ip || null,
    ]
  );

exports.list = async ({ filters, params, limit, offset }) => {
  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT h.id_historique, h.id_admin, a.nom AS admin_nom, h.entite,
            h.id_enregistrement, h.action, h.anciennes_valeurs,
            h.nouvelles_valeurs, h.date_action, h.adresse_ip
     FROM historique_modification h
     JOIN administrateur a ON a.id_admin = h.id_admin
     ${where}
     ORDER BY h.date_action DESC, h.id_historique DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return rows;
};
