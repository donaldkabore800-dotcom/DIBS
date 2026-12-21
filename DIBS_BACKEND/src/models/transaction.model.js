const pool = require('../config/db');

exports.withTransaction = async (callback) => {
  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const result = await callback(connection);
    await connection.commit();
    transactionStarted = false;
    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Échec du rollback MySQL', rollbackError.code || 'ERREUR_INCONNUE');
      }
    }
    throw error;
  } finally {
    connection.release();
  }
};
