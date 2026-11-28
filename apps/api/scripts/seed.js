import { config } from '../src/config.js';
import mysql from 'mysql2/promise';
import { hashPassword } from '../src/security.js';
if (config.production) throw new Error('Demo seed is disabled in production.');
if (!process.env.DEMO_PASSWORD || process.env.DEMO_PASSWORD.length < 12) throw new Error('Set DEMO_PASSWORD to at least 12 characters in apps/api/.env.');
const { connectionLimit, ...databaseConfig } = config.db;
const db = await mysql.createConnection(databaseConfig);
try {
  await db.beginTransaction();
  const password = await hashPassword(process.env.DEMO_PASSWORD);
  for (const [role, name] of [['admin', 'Alex Morgan'], ['teacher', 'Jordan Lee'], ['student', 'Sam Taylor']]) {
    await db.execute('INSERT IGNORE INTO users(name,email,password_hash,role) VALUES (?,?,?,?)', [name, `${role}@edulearn.local`, password, role]);
  }
  await db.execute("INSERT IGNORE INTO faculty(user_id) SELECT id FROM users WHERE role='teacher'");
  await db.execute("INSERT IGNORE INTO admins(user_id) SELECT id FROM users WHERE role='admin'");
  for (const name of ['Development', 'Design', 'Business', 'Data science']) {
    await db.execute('INSERT IGNORE INTO course_categories(name) VALUES (?)', [name]);
  }
  await db.commit();
  console.log('Local accounts and categories seeded. Existing accounts were preserved.');
} catch (error) { await db.rollback(); throw error; }
finally { await db.end(); }
