const jwt = require('jsonwebtoken');

const getToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

// Exige un token valide : req.user = { id, role }
exports.authenticate = (req, res, next) => {
  const token = getToken(req);
  if (!token) return res.status(401).json({ message: 'Token manquant' });

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!Number.isInteger(user.id) || user.id < 1 || !['admin', 'client'].includes(user.role)) {
      return res.status(401).json({ message: 'Token invalide ou expiré' });
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Token invalide ou expiré' });
  }
};

// Restreint l'accès à certains rôles : authorize('admin'), authorize('client')
exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Accès refusé' });
  }
  next();
};

// Token facultatif : utile pour le formulaire de contact (visiteurs ou clients)
exports.optionalAuthenticate = (req, res, next) => {
  const token = getToken(req);
  if (token) {
    try {
      const user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      if (Number.isInteger(user.id) && user.id > 0 && ['admin', 'client'].includes(user.role)) {
        req.user = user;
      }
    } catch {
      // token invalide : on traite la requête comme celle d'un visiteur
    }
  }
  next();
};