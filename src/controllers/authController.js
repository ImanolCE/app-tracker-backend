// src/controllers/authController.js
import sql from '../db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

/**
 * POST /api/auth/register
 * (Si ya te funcionaba, puedes dejarlo, pero lo incluyo por completitud)
 */
export const register = async (req, res) => {
  try {
    const { nombre, email, password, rol = 'delivery' } = req.body || {};

    if (!nombre || !email || !password) {
      return res.status(400).json({ message: 'nombre, email y password son requeridos' });
    }

    const hash = await bcrypt.hash(password, 10);

    // Busca id del rol por nombre; si no existe, intenta rol 2 (delivery) como fallback
    const rolRows = await sql`
      select id from roles where lower(nombre) = ${rol.toLowerCase()} limit 1
    `;
    const rol_id = rolRows.length ? rolRows[0].id : 2;

    const rows = await sql`
      insert into usuarios (nombre, email, password, rol_id)
      values (${nombre}, ${email.toLowerCase()}, ${hash}, ${rol_id})
      returning id, nombre, email, rol_id
    `;

    res.status(201).json({ usuario: rows[0] });
  } catch (e) {
    console.error('REGISTER ERROR:', e);
    res.status(500).json({ message: 'Error registrando usuario' });
  }
};

/**
 * POST /api/auth/login
 * Body: { email, password } o { username, password }
 */
export const login = async (req, res) => {
  try {
    // Acepta email o username (algunos front envían username)
    const { email, username, password } = req.body || {};

    const userKey = (email ?? username ?? '').toString().trim().toLowerCase();

    if (!userKey || !password) {
      // Evita pasar undefined al SQL
      return res
        .status(400)
        .json({ message: 'email/username y password son requeridos' });
    }

    // Busca por email
    const rows = await sql`
      select u.id,
             u.nombre,
             u.email,
             u.password,
             r.nombre as rol
      from usuarios u
      join roles r on r.id = u.rol_id
      where lower(u.email) = ${userKey}
      limit 1
    `;

    if (!rows.length) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const user = rows[0];

    const ok = await bcrypt.compare(password, user.password ?? '');
    if (!ok) {
      return res.status(401).json({ message: 'Credenciales inválidas' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.warn('JWT_SECRET no está definido en .env');
    }

    const token = jwt.sign(
      { uid: user.id, rol: user.rol },
      secret || 'dev-secret',
      { expiresIn: '12h' }
    );

    return res.json({
      token,
      usuario: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    });
  } catch (e) {
    console.error('LOGIN ERROR:', e);
    return res.status(500).json({ message: 'Error en login' });
  }
};
