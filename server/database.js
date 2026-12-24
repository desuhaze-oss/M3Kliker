// Inicjalizacja MariaDB. Pierwsze połączenie nie wybiera bazy.
const mysql = require('mysql2/promise');
const fs = require('node:fs/promises');
const path = require('node:path');

function databaseConfig(env = process.env) {
  return {
    name:env.DB_NAME || 'm3kliker',
    connection:{
      host:env.DB_HOST || '127.0.0.1',
      port:Number(env.DB_PORT || 3307),
      user:env.DB_USER || 'root',
      password:env.DB_PASSWORD || '',
      connectTimeout:2500
    }
  };
}

async function initializeDatabase({env = process.env, connect = mysql.createConnection,
  readFile = fs.readFile} = {}) {
  const {name,connection} = databaseConfig(env);
  const db = await connect({...connection,multipleStatements:true});
  try {
    const identifier = mysql.escapeId(name);
    await db.query('CREATE DATABASE IF NOT EXISTS ' + identifier +
      ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    await db.query('USE ' + identifier);
    const [rows] = await db.query(
      'SELECT 1 FROM information_schema.tables WHERE table_schema = ? AND table_name = ? LIMIT 1',
      [name,'player_profile']);
    if (rows.length) return {created:false, name};
    for (const file of ['schema.sql','seed.sql']) {
      const sql = await readFile(path.join(__dirname,file),'utf8');
      await db.query(sql);
    }
    return {created:true, name};
  } finally {
    await db.end();
  }
}

module.exports = {databaseConfig, initializeDatabase};
