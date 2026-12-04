import { db } from "../pool.js";

const SELECT_ESPECIALIDAD = `
    SELECT
        e.id,
        e.nombre,
        e.descripcion,
        e.monto_consulta,
        e.duracion,
        COALESCE(
            JSON_AGG(
                JSON_BUILD_OBJECT('id', m.id, 'nombre', m.nombre, 'apellido', m.apellido)
                ORDER BY m.apellido
            ) FILTER (WHERE m.id IS NOT NULL),
            '[]'
        ) AS medicos
    FROM especialidades e
    LEFT JOIN medicos m ON m.especialidad = e.id
`;

export async function getEspecialidades() {
    const result = await db.query(`${SELECT_ESPECIALIDAD} GROUP BY e.id ORDER BY e.id`);
    return result.rows;
}

export async function getEspecialidad(id) {
    const result = await db.query(`${SELECT_ESPECIALIDAD} WHERE e.id = $1 GROUP BY e.id`, [id]);
    return result.rows[0];
}

export async function existeEspecialidad(id) {
    const result = await db.query("SELECT 1 FROM especialidades WHERE id = $1", [id]);
    return result.rowCount > 0;
}

export async function crearEspecialidad({ nombre, descripcion, monto, duracion }) {
    const result = await db.query(`INSERT INTO especialidades 
        (nombre, descripcion, monto_consulta, duracion) 
        VALUES ($1, $2, $3, $4) RETURNING *`,
        [nombre, descripcion, monto, duracion]);
    return result.rows[0];
}

export async function actualizarEspecialidad(id, { nombre, descripcion, monto, duracion }) {
    const { rows } = await db.query(
        `UPDATE especialidades
         SET nombre = $1, descripcion = $2, monto_consulta = $3, duracion = $4
         WHERE id = $5
         RETURNING *`,
        [nombre, descripcion, monto, duracion, id]
    );
    return rows[0];
}

export async function borrarEspecialidad(id) {
    const result = await db.query("DELETE FROM especialidades WHERE id = $1", [id]);
    return result.rowCount;
}
