import pg from 'pg';
import bcrypt from 'bcryptjs';
import { crearApp } from './app.js';
const { DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, PORT = '3000' } = process.env;
if (!DATABASE_URL || !JWT_SECRET)
    throw new Error('Faltan DATABASE_URL o JWT_SECRET');
const db = new pg.Pool({ connectionString: DATABASE_URL });
db.on('error', e => console.error('Error de base de datos:', e.message));
await db.query('ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE');
if (ADMIN_EMAIL && ADMIN_PASSWORD)
    await db.query("INSERT INTO usuarios(nombre,email,password_hash,rol) VALUES('Administrador',$1,$2,'admin') ON CONFLICT DO NOTHING", [ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 10)]);
crearApp(db, JWT_SECRET).listen(Number(PORT), () => console.log('API en puerto ' + PORT));
