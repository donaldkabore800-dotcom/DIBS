const pool = require('../config/db');

exports.findClientByEmail = async (email) => {
  const [rows] = await pool.query(
    'SELECT id_client, nom, prenom, email, mot_de_passe FROM client WHERE email = ? AND actif = 1',
    [email]
  );
  return rows[0] || null;
};

exports.findRegisteredClient = async (email) => {
  const [rows] = await pool.query('SELECT id_client FROM client WHERE email = ?', [email]);
  return rows[0] || null;
};

exports.findClientByGoogleSub = async (googleSub) => {
  const [rows] = await pool.query(
    'SELECT id_client, nom, prenom, email, actif FROM client WHERE google_sub = ?',
    [googleSub]
  );
  return rows[0] || null;
};

exports.findClientForGoogleEmail = async (email) => {
  const [rows] = await pool.query(
    'SELECT id_client, nom, prenom, email, actif, google_sub FROM client WHERE email = ?',
    [email]
  );
  return rows[0] || null;
};

exports.linkGoogleSub = async (id, googleSub) => {
  const [result] = await pool.query(
    'UPDATE client SET google_sub = ? WHERE id_client = ? AND google_sub IS NULL AND actif = 1',
    [googleSub, id]
  );
  return result.affectedRows === 1;
};

exports.createGoogleClient = async ({ nom, prenom, email, motDePasseHash, googleSub }) => {
  const [result] = await pool.query(
    `INSERT INTO client (nom, prenom, email, telephone, mot_de_passe, google_sub)
     VALUES (?, ?, ?, NULL, ?, ?)`,
    [nom, prenom, email, motDePasseHash, googleSub]
  );
  return result.insertId;
};

exports.createClient = async ({ nom, prenom, email, telephone, motDePasseHash }) => {
  const [result] = await pool.query(
    'INSERT INTO client (nom, prenom, email, telephone, mot_de_passe) VALUES (?, ?, ?, ?, ?)',
    [nom, prenom, email, telephone, motDePasseHash]
  );
  return result.insertId;
};

exports.findAdminByEmail = async (email) => {
  const [rows] = await pool.query(
    'SELECT id_admin, nom, email, mot_de_passe FROM administrateur WHERE email = ?',
    [email]
  );
  return rows[0] || null;
};

exports.getClientProfile = async (id) => {
  const [rows] = await pool.query(
    'SELECT id_client AS id, nom, prenom, email, telephone FROM client WHERE id_client = ? AND actif = 1',
    [id]
  );
  return rows[0] || null;
};

exports.getAdminProfile = async (id) => {
  const [rows] = await pool.query(
    'SELECT id_admin AS id, nom, email FROM administrateur WHERE id_admin = ?',
    [id]
  );
  return rows[0] || null;
};
