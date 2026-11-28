import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
export const config = {
  production: process.env.NODE_ENV === 'production',
  facultyRegistrationCode: process.env.FACULTY_REGISTRATION_CODE || '',
  adminRegistrationCode: process.env.ADMIN_REGISTRATION_CODE || '',
  devResetLink: process.env.DEV_RESET_LINK === 'true' && process.env.NODE_ENV !== 'production',
  port: Number(process.env.PORT || 4000),
  origin: process.env.APP_ORIGIN || 'http://localhost:3000',
  db: {
    host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'moodle', connectionLimit: 10,
    timezone: 'Z', decimalNumbers: true
  }
};
