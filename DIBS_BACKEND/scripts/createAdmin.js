require('dotenv').config();

const bcrypt = require('bcrypt');
const pool = require('../src/config/db');
const { askLine, askHidden } = require('./secure-prompts');

async function createAdmin() {
  const nom = await askLine('Nom de l’administrateur : ');
  const email = (await askLine('Email de l’administrateur : ')).toLowerCase();
  if (!nom || nom.length > 100 || !/^\S+@\S+\.\S+$/.test(email) || email.length > 150) {
    throw new Error('Nom ou adresse email invalide.');
  }

  const confirmation = await askLine(`Créer un nouvel administrateur ${email} ? Tape OUI : `);
  if (confirmation !== 'OUI') throw new Error('Opération annulée.');

  const motDePasse = await askHidden('Mot de passe (saisie masquée) : ');
  const confirmationMotDePasse = await askHidden('Confirmer le mot de passe : ');
  if (
    Array.from(motDePasse).length < 12 ||
    Buffer.byteLength(motDePasse, 'utf8') > 72 ||
    motDePasse !== confirmationMotDePasse
  ) {
    throw new Error('Mot de passe invalide ou non confirmé (12 caractères minimum, 72 octets maximum).');
  }

  const hash = await bcrypt.hash(motDePasse, 12);
  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const [admins] = await connection.query(
      'SELECT id_admin FROM administrateur ORDER BY id_admin FOR UPDATE'
    );
    const usedIds = new Set(admins.map((admin) => Number(admin.id_admin)));
    let id = 1;
    while (id <= 255 && usedIds.has(id)) id += 1;
    if (id > 255) throw new Error('La limite de comptes administrateur est atteinte.');

    await connection.query(
      'INSERT INTO administrateur (id_admin, nom, email, mot_de_passe) VALUES (?, ?, ?, ?)',
      [id, nom, email, hash]
    );
    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      throw new Error('Un compte administrateur utilise déjà cette adresse email.');
    }
    throw error;
  } finally {
    connection.release();
  }

  console.log('Nouvel administrateur créé.');
}

createAdmin()
  .catch((error) => {
    console.error(`Échec de la création : ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
