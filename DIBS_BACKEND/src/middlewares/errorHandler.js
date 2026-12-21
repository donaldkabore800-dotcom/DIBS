module.exports = (err, req, res, next) => {
  const databaseConflict = [
    'ER_DUP_ENTRY',
    'ER_ROW_IS_REFERENCED_2',
    'ER_NO_REFERENCED_ROW_2',
  ].includes(err.code);
  const status = databaseConflict
    ? 409
    : Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
      ? err.status
      : 500;

  if (status >= 500) {
    console.error('Erreur serveur', {
      method: req.method,
      path: req.path,
      code: err.code || 'ERREUR_INCONNUE',
    });
  }

  res.status(status).json({
    message: databaseConflict
      ? 'Conflit avec une donnée existante ou référencée'
      : status < 500
        ? err.message
        : 'Erreur interne du serveur',
  });
};