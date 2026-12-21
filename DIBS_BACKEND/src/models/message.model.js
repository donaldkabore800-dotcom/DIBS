const pool = require('../config/db');

exports.create = async ({ clientId, nom, email, telephone, sujet, contenu }) => {
  await pool.query(
    `INSERT INTO message (id_client, nom_expediteur, email, telephone, sujet, contenu)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [clientId, nom, email, telephone, sujet, contenu]
  );
};
