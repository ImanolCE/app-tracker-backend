// src/controllers/ubicacionesController.js
import sql from '../db.js';

// GET /api/ubicaciones
// Última ubicación por usuario + status calculado (working si last_seen < 20s)
export async function ultimasUbicaciones(_req, res) {
  try {
    const rows = await sql/*sql*/`
      with ult as (
        select distinct on (u.id)
          u.id as usuario_id,
          u.nombre,
          u.status     as status_db,
          u.last_seen,
          ub.lat,
          ub.lng,
          ub.fecha
        from usuarios u
        left join ubicaciones ub on ub.usuario_id = u.id
        order by u.id, ub.fecha desc
      )
      select
        usuario_id,
        nombre,
        lat,
        lng,
        fecha,
        last_seen,
        status_db,
        case
          when last_seen is not null and last_seen > now() - interval '20 seconds'
            then 'working'
          else 'off'
        end as status
      from ult
      order by usuario_id;
    `;
    return res.json(rows);
  } catch (err) {
    console.error('GET UBICACIONES ERROR:', err);
    return res.status(500).json({ message: 'DB error' });
  }
}

// POST /api/ubicaciones
// body: { usuario_id: number, lat: number, lng: number, status?: 'working'|'off' }
export async function registrarUbicacion(req, res) {
  try {
    const { usuario_id, lat, lng, status } = req.body || {};
    if (!usuario_id || typeof lat !== 'number' || typeof lng !== 'number') {
      return res.status(400).json({ message: 'usuario_id, lat y lng son requeridos' });
    }

    await sql.begin(async (tx) => {
      await tx/*sql*/`
        insert into ubicaciones (usuario_id, lat, lng, fecha, geom)
        values (${usuario_id}, ${lat}, ${lng}, now(), ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326))
      `;

      await tx/*sql*/`
        update usuarios
        set last_seen = now(),
            status = ${status ?? 'working'}
        where id = ${usuario_id}
      `;
    });

    // emitir por socket (server.js debe setear app.set('io', io))
    try {
      const io = req.app.get('io');
      io?.emit('ubicacion', { usuario_id, lat, lng, status: status ?? 'working' });
    } catch (_e) {}

    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('REGISTRAR UBICACION ERROR:', err);
    return res.status(500).json({ message: 'Error al registrar ubicación' });
  }
}
