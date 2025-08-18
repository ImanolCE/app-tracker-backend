// src/controllers/paquetesController.js
import sql from '../db.js';

// ---------- Helpers ----------
const validStates = new Map([
  ['en transito', 'En transito'],
  ['en tránsito', 'En transito'],   // acepta con acento también
  ['transito',    'En transito'],
  ['entregado',   'Entregado'],
  ['regresado',   'Regresado'],
]);

function normalizeEstado(v) {
  if (!v) return null;
  const key = String(v).toLowerCase().trim();
  return validStates.get(key) ?? null;
}

async function updateEstadoById(pid, estadoRaw, res) {
  const estado = normalizeEstado(estadoRaw);

  if (!Number.isInteger(pid)) {
    return res.status(400).json({ message: 'id de paquete inválido' });
  }
  if (!estado) {
    return res.status(400).json({ message: 'Estado inválido (use En transito, Entregado o Regresado)' });
  }

  const [row] = await sql`
    update paquetes
    set status = ${estado}
    where id = ${pid}
    returning id, direccion_entrega, status, usuario_id
  `;
  if (!row) return res.status(404).json({ message: 'Paquete no encontrado' });
  return res.json(row);
}

// ---------- Controladores ----------

// GET /api/paquetes  (opcional ?usuario_id=)
export const listarPaquetes = async (req, res) => {
  const { usuario_id } = req.query;
  try {
    if (usuario_id !== undefined) {
      const uid = Number(usuario_id);
      if (!Number.isInteger(uid)) {
        return res.status(400).json({ message: 'usuario_id inválido (query)' });
      }
      const rows = await sql`
        select id, direccion_entrega, status, usuario_id
        from paquetes
        where usuario_id = ${uid}
        order by id desc
      `;
      return res.json(rows);
    }

    const rows = await sql`
      select id, direccion_entrega, status, usuario_id
      from paquetes
      order by id desc
    `;
    return res.json(rows);
  } catch (e) {
    console.error('LISTAR PAQ ERROR:', e);
    return res.status(500).json({ message: 'Error listando paquetes' });
  }
};

// GET /api/paquetes/usuario/:id    (o)   GET /api/paquetes/:usuario_id
export const listarPorUsuario = async (req, res) => {
  try {
    const { id, usuario_id: usuarioIdParam } = req.params;
    const { usuario_id: usuarioIdQuery, id: idQuery } = req.query || {};
    const uid = Number(id ?? usuarioIdParam ?? usuarioIdQuery ?? idQuery);

    if (!Number.isInteger(uid)) {
      return res.status(400).json({ message: 'usuario_id inválido (params)' });
    }

    const rows = await sql`
      select id, direccion_entrega, status, usuario_id
      from paquetes
      where usuario_id = ${uid}
      order by id desc
    `;
    return res.json(rows);
  } catch (e) {
    console.error('LISTAR USUARIO PAQ ERROR:', e);
    return res.status(500).json({ message: 'Error listando paquetes' });
  }
};

// POST /api/paquetes/asignar  { direccion_entrega, usuario_id }
export const asignarPaquete = async (req, res) => {
  const { direccion_entrega, usuario_id } = req.body;
  const dir = direccion_entrega;
  const uid = Number(usuario_id);

  if (!dir || !Number.isInteger(uid)) {
    return res.status(400).json({ message: 'direccion_entrega y usuario_id válidos requeridos' });
  }

  try {
    const existe = await sql`select id from usuarios where id=${uid} limit 1`;
    if (!existe.length) return res.status(400).json({ message: 'Usuario no existe' });

    const [row] = await sql`
      insert into paquetes (direccion_entrega, status, usuario_id)
      values (${dir}, 'En transito', ${uid})
      returning id, direccion_entrega, status, usuario_id
    `;
    return res.status(201).json(row);
  } catch (e) {
    console.error('ASIGNAR PAQ ERROR:', e);
    return res.status(500).json({ message: 'Error al asignar paquete' });
  }
};

// PUT /api/paquetes/estado  { id, status|estado }
export const cambiarEstado = async (req, res) => {
  try {
    const pid = Number(req.body.id);
    const estado = req.body.status ?? req.body.estado;
    return await updateEstadoById(pid, estado, res);
  } catch (e) {
    console.error('CAMBIAR STATUS ERROR:', e);
    return res.status(500).json({ message: 'Error al cambiar estado' });
  }
};

// PUT /api/paquetes/:id/estado  { status|estado }
export const cambiarEstadoParam = async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const estado = req.body.status ?? req.body.estado;
    return await updateEstadoById(pid, estado, res);
  } catch (e) {
    console.error('CAMBIAR STATUS PARAM ERROR:', e);
    return res.status(500).json({ message: 'Error al cambiar estado' });
  }
};

// GET /api/paquetes/counts  -> [{usuario_id, total}]
export const contarPorUsuario = async (_req, res) => {
  try {
    const rows = await sql`
      select usuario_id, count(*)::int as total
      from paquetes
      group by usuario_id
      order by usuario_id
    `;
    return res.json(rows);
  } catch (e) {
    console.error('CONTAR PAQ ERROR:', e);
    return res.status(500).json({ message: 'Error obteniendo conteos' });
  }
};
