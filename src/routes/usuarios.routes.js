import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { listarUsuarios } from '../controllers/usuarios.controller.js';

const router = Router();

// GET /api/usuarios           -> todos
// GET /api/usuarios?rol=delivery -> sólo deliveries
router.get('/', requireAuth, listarUsuarios);

export default router;
