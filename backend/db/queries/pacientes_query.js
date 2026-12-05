import { db } from "../pool.js";
import bcrypt from "bcrypt";

export async function getPacientePorId(id) {
    const result = await db.query(
        `SELECT id, dni, nombre, apellido,
                TO_CHAR(fechaDeNacimiento, 'YYYY-MM-DD') AS "fechaDeNacimiento",
                historiaClinica AS "historiaClinica"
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

    const coincide = await bcrypt.compare(contra, paciente.contra);
    if (!coincide) return null;

    const {contra: _, ...datos } = paciente;
    return datos;
}

export async function crearPaciente({
    dni, contra, nombre, apellido,
    fechaDeNacimiento, historiaClinica
}) {
    const hash = await bcrypt.hash(contra, 10);

    const result = await db.query(`
        INSERT INTO pacientes 
        (dni, contra, nombre, apellido, fechaDeNacimiento, historiaClinica)
        VALUES ($1,$2,$3,$4,$5,$6)
        RETURNING id, dni, nombre, apellido`,
        [dni, hash, nombre, apellido,
         fechaDeNacimiento, historiaClinica ?? null]
    );

    return result.rows[0];
}

export async function actualizarHistoriaClinica(id, historiaClinica) {
    const result = await db.query(
        `UPDATE pacientes SET historiaClinica = $2 WHERE id = $1
         RETURNING id, historiaClinica AS "historiaClinica"`,
        [id, historiaClinica]
    );
    return result.rows[0];
}
