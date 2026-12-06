const mysql = require('mysql2/promise');

/**
 * Creates a MySQL connection pool using environment variables.
 * Never hardcode database credentials in source files.
 */
function createPool() {
  return mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'securegate_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4'
  });
}

const pool = createPool();

/**
 * Verifies database connectivity on server startup.
 * Logs a clear diagnostic message without exposing credentials.
 */
async function testDatabaseConnection(dbPool = pool) {
  const connection = await dbPool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  createPool,
  testDatabaseConnection
};
