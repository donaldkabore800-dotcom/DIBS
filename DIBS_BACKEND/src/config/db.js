const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY === 'true',
  ssl:
    process.env.DB_SSL === 'true'
      ? { rejectUnauthorized: true, minVersion: 'TLSv1.2' }
      : undefined,
});

module.exports = pool;