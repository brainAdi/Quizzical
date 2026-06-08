const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function init() {
  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  };

  console.log('Connecting to MySQL with credentials:', {
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password ? '****' : '(none)'
  });

  let connection;
  try {
    connection = await mysql.createConnection(dbConfig);
    console.log('Connected to MySQL successfully.');

    // 1. Create database if not exists
    const dbName = process.env.DB_NAME || 'quiz_db';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`Database "${dbName}" checked/created.`);

    // 2. Select the database
    await connection.query(`USE \`${dbName}\``);
    console.log(`Switched to database "${dbName}".`);

    // 3. Read schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`schema.sql not found at ${schemaPath}`);
    }
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    // 4. Strip single-line and multi-line comments
    const cleanSql = schemaSql
      .replace(/--.*$/gm, '')       // Remove standard single-line comments
      .replace(/#.*$/gm, '')        // Remove hash comments
      .replace(/\/\*[\s\S]*?\*\//g, ''); // Remove block comments

    // 5. Split and execute DDL commands
    const statements = cleanSql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    console.log(`Executing ${statements.length} SQL DDL statements...`);
    for (const sql of statements) {
      const firstLine = sql.split('\n')[0];
      console.log(`Running: ${firstLine}...`);
      await connection.query(sql);
    }

    console.log('Database initialization completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) await connection.end();
  }
}

init();
