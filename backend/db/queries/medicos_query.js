import { db } from "../pool.js";

const COLUMNAS_MEDICO = `
    id, nombre, apellido, especialidad,
    TO_CHAR(fecha_nacimiento, 'YYYY-MM-DD') AS "fecha_nacimiento", mail`;

export async function getMedicosPorEspecialidad(idEspecialidad) {
    const result = await db.query(
        "SELECT id, nombre, apellido FROM medicos WHERE especialidad = $1 ORDER BY apellido",
        [idEspecialidad]
    );
    return result.rows;
}

export async function getMedico(id) {
    const result = await db.query(`SELECT ${COLUMNAS_MEDICO} FROM medicos WHERE id = $1`, [id]);
    return result.rows[0];
}

export async function existeMedico(id) {
    const result = await db.query("SELECT 1 FROM medicos WHERE id = $1", [id]);
    return result.rowCount > 0;
}

export async function crearMedico({ nombre, apellido, especialidad, fechaDeNacimiento, mail }) {
    const result = await db.query(
        `INSERT INTO medicos (nombre, apellido, especialidad, fecha_nacimiento, mail)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLUMNAS_MEDICO}`,
        [nombre, apellido, especialidad, fechaDeNacimiento, mail]
    );
    return result.rows[0];
}

export async function actualizarMedico(id, { nombre, apellido, especialidad, fechaDeNacimiento, mail }) {
    const result = await db.query(
        `UPDATE medicos
         SET nombre = $1, apellido = $2, especialidad = $3, fecha_nacimiento = $4, mail = $5
         WHERE id = $6
         RETURNING ${COLUMNAS_MEDICO}`,
        [nombre, apellido, especialidad, fechaDeNacimiento, mail, id]
    );
    return result.rows[0];
}

// Al borrar un médico se borran también sus turnos (ON DELETE CASCADE)
export async function borrarMedico(id) {
    const result = await db.query("DELETE FROM medicos WHERE id = $1", [id]);
    return result.rowCount;
}

export async function getMedicos(){
    const result = await db.query(`SELECT ${COLUMNAS_MEDICO} FROM medicos m ORDER BY m.id`);
    return result.rows;
}