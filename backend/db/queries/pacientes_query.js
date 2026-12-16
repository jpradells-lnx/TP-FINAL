import { db } from "../pool.js";
import bcryptjs from "bcryptjs";

export async function getPacientePorId(id) {
    const result = await db.query(
        `SELECT id, dni, nombre, apellido,
                TO_CHAR(fecha_nacimiento, 'YYYY-MM-DD') AS "fecha_nacimiento", historia_clinica
         FROM pacientes WHERE id = $1`,
        [id]
    );
    return result.rows[0];
}

export async function getPacientePorDni(dni) {
    const result = await db.query("SELECT id, nombre, apellido FROM pacientes WHERE dni = $1 LIMIT 1", [dni]);
    return result.rows[0];
}

// Devuelve el paciente si el DNI y la contraseña coinciden, o undefined si no
export async function getPacienteLogin(dni, contra) {
    const result = await db.query(
        "SELECT id, dni, nombre, apellido, contra, rol FROM pacientes WHERE dni = $1 LIMIT 1",
        [dni]
    );
    const paciente = result.rows[0];
    if (!paciente) return undefined;

    const coincide = await bcryptjs.compare(contra, paciente.contra);
    if (!coincide) return null;

    const {contra: _, ...datos } = paciente;
    return datos;
}

export async function crearPaciente({
    dni, contra, nombre, apellido,
    fechaDeNacimiento, historiaClinica
}) {
    const hash = await bcryptjs.hash(contra, 10);

    const result = await db.query(`
        INSERT INTO pacientes 
        (dni, contra, nombre, apellido, fecha_nacimiento, historia_clinica)
        VALUES ($1,$2,$3,$4,$5,$6)
        RETURNING id, dni, nombre, apellido`,
        [dni, hash, nombre, apellido,
         fechaDeNacimiento, historiaClinica ?? null]
    );

    return result.rows[0];
}

export async function actualizarHistoriaClinica(id, historiaClinica) {
    const result = await db.query(
        `UPDATE pacientes SET historia_clinica = $2 WHERE id = $1
         RETURNING id, historia_clinica`,
        [id, historiaClinica]
    );
    return result.rows[0];
}

// query para listar todos los pacientes (excepto el admin)
export async function getPacientes() {
    const { rows } = await db.query(
        `SELECT id, dni, nombre, apellido,
        to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento
 FROM pacientes
 WHERE rol <> 'admin'
 ORDER BY apellido, nombre`
    );
    return rows;
}

// query para eliminar un paciente y liberar sus turnos asociados
export async function borrarPaciente({ idPaciente }) {
    const { rowCount } = await db.query(
        `WITH liberados AS (
             UPDATE turnos
             SET estado = CASE WHEN estado = 'reservado' THEN 'libre' ELSE estado END,
                 paciente_asociado = NULL
             WHERE paciente_asociado = $1
         )
         DELETE FROM pacientes WHERE id = $1 AND rol <> 'admin'`,
        [idPaciente]
    );
    return rowCount > 0;
}

// query para editar un usuario siendo admin
export async function actualizarPaciente({ idPaciente, nombre, apellido, fechaDeNacimiento }) {
    const { rowCount } = await db.query(
        `UPDATE pacientes SET nombre = $2, apellido = $3, fecha_nacimiento = $4
         WHERE id = $1 AND rol <> 'admin'`,
        [idPaciente, nombre, apellido, fechaDeNacimiento]
    );
    return rowCount > 0;
}
