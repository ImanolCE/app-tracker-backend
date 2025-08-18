// src/middleware/auth.js
import jwt from 'jsonwebtoken';

/**
 * Valida el JWT del header Authorization: "Bearer <token>"
 * y guarda el payload normalizado en req.user
 */
const authMiddleware = (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    const [scheme, token] = auth.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Token no proporcionado' });
    }

    const secret = process.env.JWT_SECRET || process.env.JWT_KEY || 'changeme';
    const payload = jwt.verify(token, secret);

    req.user = {
      id: payload.sub ?? payload.id ?? payload.userId ?? payload.uid ?? null,
      role: payload.role ?? payload.rol ?? null,
      email: payload.email ?? null,
      ...payload,
    };

    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Token inválido o expirado' });
  }
};

/**
 * (Opcional) Restringe por roles
 * Uso: app.use('/ruta', authMiddleware, requireRoles('admin','delivery'), rutas);
 */
const requireRoles = (...roles) => (req, res, next) => {
  const userRole = req.user?.role;
  if (!userRole) return res.status(403).json({ message: 'Rol no encontrado' });
  if (!roles.includes(userRole)) {
    return res.status(403).json({ message: 'No autorizado' });
  }
  return next();
};

// Exports
export { authMiddleware, requireRoles };

// 👇 Añadido para que tus rutas puedan hacer: import { requireAuth } from '../middleware/auth.js';
export { authMiddleware as requireAuth };

// Default (compat)
export default authMiddleware;
