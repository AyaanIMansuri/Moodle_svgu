import mysql from 'mysql2/promise';
import { readdir, readFile } from 'node:fs/promises';
import { config } from '../src/config.js';
const { connectionLimit, ...databaseConfig } = config.db;
const connection = await mysql.createConnection({ ...databaseConfig, multipleStatements: true });
try {
  const [[{ acquired }]] = await connection.query("SELECT GET_LOCK('edulearn_migrations', 30) AS acquired");
  if (!acquired) throw new Error('Another migration is running.');
  await connection.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(190) PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
  const directory = new URL('../database/migrations/', import.meta.url);
  for (const name of (await readdir(directory)).filter(x => x.endsWith('.sql')).sort()) {
    const [existing] = await connection.execute('SELECT name FROM schema_migrations WHERE name=?', [name]);
    if (existing.length) continue;
    await connection.query(await readFile(new URL(name, directory), 'utf8'));
    await connection.execute('INSERT INTO schema_migrations(name) VALUES (?)', [name]);
    console.log(`Applied ${name}`);
  }
} finally {
  await connection.query("SELECT RELEASE_LOCK('edulearn_migrations')").catch(() => {});
  await connection.end();
}
