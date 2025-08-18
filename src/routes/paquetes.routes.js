// src/routes/paquetes.routes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  listarPaquetes,
  listarPorUsuario,
  asignarPaquete,
  cambiarEstado,        // PUT /api/paquetes/estado   { id, status|estado }
  cambiarEstadoParam,   // PUT /api/paquetes/:id/estado  { status|estado }
  contarPorUsuario,
} from '../controllers/paquetesController.js';

const router = Router();

// Listados
router.get('/', requireAuth, listarPaquetes);
router.get('/usuario/:id', requireAuth, listarPorUsuario);

router.get('/counts', requireAuth, contarPorUsuario);

// Asignación
router.post('/asignar', requireAuth, asignarPaquete);

// Cambios de estado (ambas variantes)
router.put('/estado', requireAuth, cambiarEstado);
router.put('/:id/estado', requireAuth, cambiarEstadoParam);

export default router;
