// src/server.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';

import authRoutes from './routes/auth.routes.js';
import paquetesRoutes from './routes/paquetes.routes.js';
import ubicacionesRoutes from './routes/ubicaciones.routes.js';
import sql from './db.js';

import ubicacionesRouter from './routes/ubicaciones.routes.js';
import  authMiddleware from './middleware/auth.js';
import usuariosRoutes from './routes/usuarios.routes.js';


dotenv.config();

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

// --- http + socket.io ---
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });
app.set('io', io);    

app.use('/api/ubicaciones', ubicacionesRouter);

// deja io disponible para los controllers
app.set('io', io);
app.use((req, _res, next) => {
  req.io = io;
  next();
});

// --- Rutas HTTP ---
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', authMiddleware, usuariosRoutes);
app.use('/api/ubicaciones', authMiddleware, ubicacionesRoutes);
app.use('/api/paquetes', authMiddleware, paquetesRoutes);

app.get('/api/health-db', async (_req, res) => {
  try {
    const [row] = await sql`select now() as now`;
    res.json({ ok: true, now: row.now });
  } catch (e) {
    console.error('DB ERROR:', e);
    res.status(500).json({ ok: false, error: String(e) });
  }
});

// --- Socket.io ---
io.on('connection', (socket) => {
  console.log('Cliente conectado');

  // Si un cliente manda "ubicacion", la rebotamos para admins conectados
  socket.on('ubicacion', (payload) => {
    io.emit('ubicacion', payload);
  });

  socket.on('disconnect', async () => {
    const uid = socket.userId;
    if (uid) await sql`update usuarios set status='off' where id=${uid}`;
    io.emit('delivery:status', { userId: uid, status: 'off' });
  });
});

// --- Start ---
const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () =>
  console.log(`API lista en http://localhost:${PORT}`)
);
