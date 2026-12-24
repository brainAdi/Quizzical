const mysql = require('mysql2/promise');
require('dotenv').config();

// ==========================================
// OPTION A: Local MySQL Connection (Default)
// ==========================================
// const pool = mysql.createPool({
//   host: process.env.DB_HOST,
//   port: parseInt(process.env.DB_PORT || '3306'),
//   user: process.env.DB_USER,
//   password: process.env.DB_PASSWORD,
//   database: process.env.DB_NAME,
//   waitForConnections: true,
//   connectionLimit: 10,
//   queueLimit: 0
// });

// // Test connection
// pool.getConnection()
//   .then(connection => {
//     console.log('Local MySQL database connected successfully!');
//     connection.release();
//   })
//   .catch(err => {
//     console.log('--- DATABASE CONNECTION NOTE ---');
//     console.log('Local MySQL connection failed: ', err.message);
//     console.log('If you are using Supabase, please follow the instructions in README.md to toggle OPTION B in src/db.js.');
//     console.log('--------------------------------');
//   });

// module.exports = pool;


// ==========================================
// OPTION B: Supabase (PostgreSQL) Connection
// ==========================================
// To use Supabase, make sure to install 'pg' (npm install pg),
// uncomment the block below, and comment out the OPTION A block above.
const { Pool } = require('pg');

const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Helper to convert MySQL '?' placeholders to PostgreSQL '$1', '$2' placeholders
function convertPlaceholders(sql) {
  let index = 1;
  return sql.replace(/\?/g, () => `$${index++}`);
}

module.exports = {
  query: async (sql, params = []) => {
    const pgSql = convertPlaceholders(sql);
    const result = await pgPool.query(pgSql, params);
    return [result.rows];
  },
  
  getConnection: async () => {
    const client = await pgPool.connect();
    
    return {
      query: async (sql, params = []) => {
        const pgSql = convertPlaceholders(sql);
        const result = await client.query(pgSql, params);
        return [result.rows];
      },
      beginTransaction: async () => {
        await client.query('BEGIN');
      },
      commit: async () => {
        await client.query('COMMIT');
      },
      rollback: async () => {
        await client.query('ROLLBACK');
      },
      release: () => {
        client.release();
      }
    };
  }
};

pgPool.connect()
  .then(() => console.log('Supabase (PostgreSQL) connected successfully!'))
  .catch(err => console.error('Supabase connection error:', err.message));


