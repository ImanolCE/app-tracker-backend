import postgres from 'postgres';
import dotenv from 'dotenv';
dotenv.config();

// IMPORTANTE: prepare:false para el pooler (puerto 6543) y SSL obligatorio
const sql = postgres(process.env.SUPABASE_URL, {
  ssl: 'require',
  prepare: false,
  max: 5,            // opcional, limita conexiones
  idle_timeout: 20   // opcional
});

export default sql;
