require('dotenv').config();

const bcrypt = require('bcrypt');
const pool = require('../src/config/db');
const { askLine, askHidden } = require('./secure-prompts');

async function resetAdminPassword() {
  const email = (await askLine('Email du compte administrateur : ')).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 150) {
    throw new Error('Adresse email invalide.');
  }

  const confirmation = await askLine(`Pour confirmer le compte ${email}, tape OUI : `);
  if (confirmation !== 'OUI') {
    throw new Error('Réinitialisation annulée.');
  }

  const password = await askHidden('Nouveau mot de passe (saisie masquée) : ');
  const passwordConfirmation = await askHidden('Confirmer le mot de passe : ');
  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (Array.from(password).length < 12 || passwordBytes > 72) {
    throw new Error('Le mot de passe doit contenir au moins 12 caractères et 72 octets maximum.');
  }
  if (password !== passwordConfirmation) {
    throw new Error('Les mots de passe ne correspondent pas.');
  }

  const hash = await bcrypt.hash(password, 12);
  const [result] = await pool.query(
    'UPDATE administrateur SET mot_de_passe = ? WHERE email = ?',
    [hash, email]
  );
  if (result.affectedRows !== 1) {
    throw new Error('Aucun compte administrateur correspondant à cette adresse.');
  }

  console.log('Mot de passe administrateur réinitialisé.');
}

resetAdminPassword()
  .catch((error) => {
    console.error(`Échec de la réinitialisation : ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
