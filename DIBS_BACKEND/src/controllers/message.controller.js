const messageModel = require('../models/message.model');

const isEmail = (value) => typeof value === 'string' && /^\S+@\S+\.\S+$/.test(value);

exports.create = async (req, res) => {
  const { nom_expediteur, email, telephone, sujet, contenu } = req.body || {};
  const nom = typeof nom_expediteur === 'string' ? nom_expediteur.trim() : '';
  const adresse = typeof email === 'string' ? email.trim() : '';
  const tel = telephone == null || telephone === '' ? null : telephone;
  const objet = typeof sujet === 'string' ? sujet.trim() : '';
  const message = typeof contenu === 'string' ? contenu.trim() : '';
  if (
    !nom ||
    nom.length > 150 ||
    !isEmail(adresse) ||
    adresse.length > 150 ||
    (tel !== null && (typeof tel !== 'string' || tel.trim().length > 30)) ||
    !objet ||
    objet.length > 200 ||
    !message ||
    message.length > 10000
  ) {
    return res.status(400).json({ message: 'Nom, email, sujet et message sont obligatoires' });
  }

  const idClient = req.user && req.user.role === 'client' ? req.user.id : null;

  await messageModel.create({
    clientId: idClient,
    nom,
    email: adresse,
    telephone: tel ? tel.trim() : null,
    sujet: objet,
    contenu: message,
  });

  res.status(201).json({ message: 'Message envoyé' });
};