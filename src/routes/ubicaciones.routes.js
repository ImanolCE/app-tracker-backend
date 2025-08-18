// src/routes/ubicaciones.routes.js
import { Router } from 'express';
import { ultimasUbicaciones, registrarUbicacion } from '../controllers/ubicacionesController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Admin lee tablero
router.get('/', requireAuth, ultimasUbicaciones);

// Delivery envía su punto cada 10s
router.post('/', requireAuth, registrarUbicacion);

export default router;
