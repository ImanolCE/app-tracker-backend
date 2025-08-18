import sql from '../db.js';

// controllers/usuarios.controller.js
export const listarUsuarios = async (req, res) => {
  try {
    const { rol } = req.query;
    let rows;
    if (rol) {
      rows = await sql`
        select id, nombre, rol, status, lat, lng
        from usuarios
        where rol = ${rol}
        order by id
      `;
    } else {
      rows = await sql`
        select id, nombre, rol, status, lat, lng
        from usuarios
        order by id
      `;
    }
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: 'Error listando usuarios' });
  }
};

