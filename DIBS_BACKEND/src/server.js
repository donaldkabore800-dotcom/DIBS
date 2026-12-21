require('dotenv').config();

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  console.error('Configuration invalide : JWT_SECRET doit contenir au moins 32 octets.');
  process.exit(1);
}

const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Configuration invalide : PORT doit être un entier entre 1 et 65535.');
  process.exit(1);
}

const app = require('./app');
const pool = require('./config/db');

(async () => {
  try {
    await pool.query('SELECT 1');
    await pool.query('SELECT actif FROM categorie LIMIT 0');
    await pool.query('SELECT archivee FROM realisation LIMIT 0');
    await pool.query('SELECT google_sub FROM client LIMIT 0');
    console.log('Base de données connectée');
    app.listen(port, () => console.log(`Serveur démarré sur le port ${port}`));
  } catch (err) {
    if (err.code === 'ER_BAD_FIELD_ERROR') {
      console.error(
        'Schéma SQL incomplet : exécutez les migrations database/migrations/001_catalogue_archivage.sql et 002_google_auth.sql.'
      );
    } else {
      console.error('Erreur de connexion à la base :', err.code || 'ERREUR_INCONNUE');
    }
    await pool.end();
    process.exit(1);
  }
})();