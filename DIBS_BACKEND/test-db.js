
const db = require('./src/config/db');

async function testerConnexion() {
    try {
        const connection = await db.getConnection();

        console.log('Connexion à MySQL réussie !');
        console.log('Base de données : DIBS_DB');

        connection.release();
        await db.end();
    } catch (error) {
        console.error('Erreur de connexion :', error.message);
        process.exitCode = 1;
    }
}

testerConnexion();
