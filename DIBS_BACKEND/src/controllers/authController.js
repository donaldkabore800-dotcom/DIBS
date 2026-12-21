const bcrypt = require('bcrypt');
const crypto = require('node:crypto');
const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const authModel = require('../models/auth.model');

const googleClient = new OAuth2Client();

const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    algorithm: 'HS256',
  });

const isEmail = (v) => typeof v === 'string' && /^\S+@\S+\.\S+$/.test(v);

exports.register = async (req, res) => {
  const { nom, prenom, email, telephone, mot_de_passe } = req.body || {};
  const cleanNom = typeof nom === 'string' ? nom.trim() : '';
  const cleanPrenom = typeof prenom === 'string' ? prenom.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanTelephone = telephone == null || telephone === '' ? null : telephone;
  if (
    !cleanNom ||
    cleanNom.length > 100 ||
    !cleanPrenom ||
    cleanPrenom.length > 100 ||
    !isEmail(cleanEmail) ||
    cleanEmail.length > 150 ||
    typeof mot_de_passe !== 'string' ||
    mot_de_passe.length < 8 ||
    Buffer.byteLength(mot_de_passe, 'utf8') > 72 ||
    (cleanTelephone !== null &&
      (typeof cleanTelephone !== 'string' || cleanTelephone.trim().length > 30))
  ) {
    return res
      .status(400)
      .json({ message: 'Données invalides (mot de passe : 8 caractères minimum, 72 octets maximum)' });
  }

  const existing = await authModel.findRegisteredClient(cleanEmail);
  if (existing) return res.status(409).json({ message: 'Email déjà utilisé' });

  const hash = await bcrypt.hash(mot_de_passe, 10);
  const id = await authModel.createClient({
    nom: cleanNom,
    prenom: cleanPrenom,
    email: cleanEmail,
    telephone: cleanTelephone ? cleanTelephone.trim() : null,
    motDePasseHash: hash,
  });

  res.status(201).json({
    token: signToken(id, 'client'),
    user: { id, nom: cleanNom, prenom: cleanPrenom, email: cleanEmail, role: 'client' },
  });
};

exports.login = async (req, res) => {
  const { email, mot_de_passe } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!isEmail(cleanEmail) || typeof mot_de_passe !== 'string') {
    return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
  }
  const client = await authModel.findClientByEmail(cleanEmail);

  if (!client || !(await bcrypt.compare(mot_de_passe || '', client.mot_de_passe))) {
    return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
  }

  res.json({
    token: signToken(client.id_client, 'client'),
    user: {
      id: client.id_client,
      nom: client.nom,
      prenom: client.prenom,
      email: client.email,
      role: 'client',
    },
  });
};

exports.adminLogin = async (req, res) => {
  const { email, mot_de_passe } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!isEmail(cleanEmail) || typeof mot_de_passe !== 'string') {
    return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
  }
  const admin = await authModel.findAdminByEmail(cleanEmail);

  if (!admin || !(await bcrypt.compare(mot_de_passe || '', admin.mot_de_passe))) {
    return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
  }

  res.json({
    token: signToken(admin.id_admin, 'admin'),
    user: { id: admin.id_admin, nom: admin.nom, email: admin.email, role: 'admin' },
  });
};

exports.googleLogin = async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const idToken = req.body && req.body.id_token;
  if (!clientId) {
    return res.status(503).json({ message: 'La connexion Google n’est pas configurée.' });
  }
  if (typeof idToken !== 'string' || idToken.length < 20 || idToken.length > 10000) {
    return res.status(400).json({ message: 'Jeton Google invalide' });
  }

  let googleProfile;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: clientId });
    googleProfile = ticket.getPayload();
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
    if (['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN'].includes(code)) {
      return res.status(503).json({ message: 'La vérification Google est momentanément indisponible.' });
    }
    return res.status(401).json({ message: 'Jeton Google invalide ou expiré' });
  }

  if (
    !googleProfile ||
    typeof googleProfile.sub !== 'string' ||
    typeof googleProfile.email !== 'string' ||
    googleProfile.email_verified !== true
  ) {
    return res.status(401).json({ message: 'Le compte Google doit posséder une adresse email vérifiée.' });
  }

  const email = googleProfile.email.trim().toLowerCase();
  if (!isEmail(email) || email.length > 150) {
    return res.status(401).json({ message: 'Adresse email Google invalide.' });
  }

  let client = await authModel.findClientByGoogleSub(googleProfile.sub);
  if (client && Number(client.actif) !== 1) {
    return res.status(403).json({ message: 'Ce compte client est désactivé.' });
  }

  if (!client) {
    const existing = await authModel.findClientForGoogleEmail(email);
    if (existing && Number(existing.actif) !== 1) {
      return res.status(403).json({ message: 'Ce compte client est désactivé.' });
    }
    if (existing && existing.google_sub && existing.google_sub !== googleProfile.sub) {
      return res.status(409).json({ message: 'Cette adresse est déjà liée à un autre compte Google.' });
    }

    if (existing) {
      const linked = await authModel.linkGoogleSub(existing.id_client, googleProfile.sub);
      if (!linked) {
        const linkedClient = await authModel.findClientByGoogleSub(googleProfile.sub);
        if (!linkedClient || Number(linkedClient.id_client) !== Number(existing.id_client)) {
          return res.status(409).json({ message: 'Impossible de lier ce compte Google.' });
        }
      }
      client = existing;
    } else {
      const emailName = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
      const nameParts = emailName.split(/\s+/).filter(Boolean);
      const fullName = typeof googleProfile.name === 'string' ? googleProfile.name.trim() : '';
      const fullNameParts = fullName.split(/\s+/).filter(Boolean);
      const prenom = String(googleProfile.given_name || fullNameParts[0] || nameParts[0] || 'Client')
        .trim()
        .slice(0, 100);
      const nom = String(googleProfile.family_name || fullNameParts.slice(1).join(' ') || nameParts.slice(1).join(' ') || 'Google')
        .trim()
        .slice(0, 100);
      const motDePasseHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const id = await authModel.createGoogleClient({
        nom,
        prenom,
        email,
        motDePasseHash,
        googleSub: googleProfile.sub,
      });
      client = { id_client: id, nom, prenom, email, actif: 1 };
    }
  }

  res.json({
    token: signToken(client.id_client, 'client'),
    user: {
      id: client.id_client,
      nom: client.nom,
      prenom: client.prenom,
      email: client.email,
      role: 'client',
    },
  });
};

exports.me = async (req, res) => {
  const { id, role } = req.user;
  const user =
    role === 'admin'
      ? await authModel.getAdminProfile(id)
      : await authModel.getClientProfile(id);

  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' });
  res.json({ ...user, role });
};