import { db } from "./pool.js";
import bcrypt from "bcryptjs";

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

export async function borrarEspecialidad(id) {
    const result = await db.query("DELETE FROM especialidades WHERE id = $1", [id]);
    return result.rowCount;
}

export async function getMedicosPorEspecialidad(idEspecialidad) {
    const result = await db.query(
        "SELECT id, nombre, apellido FROM medicos WHERE especialidad = $1 ORDER BY apellido",
        [idEspecialidad]
    );
    return result.rows;
}

export async function existeMedico(id) {
    const result = await db.query("SELECT 1 FROM medicos WHERE id = $1", [id]);
    return result.rowCount > 0;
}

export async function getTurnosDeMedico(idMedico) {
    const result = await db.query(`
        SELECT
            t.id,
            TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(t.hora, 'HH24:MI') AS hora,
            t.estado
        FROM turnos t
        WHERE t.medicoAsociado = $1
        AND (t.estado = 'libre' OR t.estado = 'cancelado')
        ORDER BY t.fecha, t.hora`,
        [idMedico]
    );
    return result.rows;
}

export async function getPacientePorDni(dni) {
    const result = await db.query("SELECT id, nombre, apellido FROM pacientes WHERE dni = $1 LIMIT 1", [dni]);
    return result.rows[0];
}

// Busca y reserva en una sola query el primer turno libre y futuro que cumpla los filtros:
// siempre la especialidad, y opcionalmente un médico y/o un turno puntual.
// FOR UPDATE SKIP LOCKED evita que dos pedidos simultáneos reserven el mismo turno.
export async function reservarTurno({ idPaciente, idEspecialidad, idMedico, idTurno }) {
    const result = await db.query(`
        WITH elegido AS (
            SELECT t.id
            FROM turnos t
            JOIN medicos m ON m.id = t.medicoAsociado
            WHERE (t.estado = 'libre' OR t.estado = 'cancelado')
              AND m.especialidad = $2
              AND ($3::INT IS NULL OR m.id = $3)
              AND ($4::INT IS NULL OR t.id = $4)
              AND t.fecha + t.hora > LOCALTIMESTAMP
            ORDER BY t.fecha, t.hora
            LIMIT 1
            FOR UPDATE OF t SKIP LOCKED
        )
        UPDATE turnos t
        SET estado = 'reservado', pacienteAsociado = $1
        FROM elegido e, medicos m
        WHERE t.id = e.id AND m.id = t.medicoAsociado
        RETURNING
            t.id,
            TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(t.hora, 'HH24:MI') AS hora,
            JSON_BUILD_OBJECT('id', m.id, 'nombre', m.nombre, 'apellido', m.apellido) AS medico`,
        [idPaciente, idEspecialidad, idMedico ?? null, idTurno ?? null]
    );
    return result.rows[0];
}


export async function crearPaciente({dni, contra, nombre, apellido, fechaDeNacimiento, historiaClinica}){
    const hash = await bcrypt.hash(contra, 10);
    
    const result = await db.query(`INSERT INTO pacientes 
        (dni, contra, nombre, apellido, fechaDeNacimiento, historiaClinica) VALUES ($1,$2,$3,$4,$5,$6)
        RETURNING id, dni, nombre, apellido`,
        [dni, hash, nombre, apellido, fechaDeNacimiento, historiaClinica ?? null]);
        return result.rows[0];
}

// Devuelve el paciente si el DNI y la contraseña coinciden, o undefined si no
export async function getPacienteLogin(dni, contra) {
    const result = await db.query(
        "SELECT id, dni, nombre, apellido, contra FROM pacientes WHERE dni = $1 LIMIT 1",
        [dni]
    );
    const paciente = result.rows[0];
    if (!paciente) return undefined;

    const coincide = await bcrypt.compare(contra, paciente.contra);
    if (!coincide) return undefined;

    const {contra: _, ...datos } = paciente;
    return datos;
}

// Turnos de un paciente con médico y especialidad. "pasado" es true si la fecha y hora ya pasaron.
export async function getTurnosDePaciente(idPaciente) {
    const result = await db.query(`
        SELECT
            t.id,
            TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(t.hora, 'HH24:MI') AS hora,
            t.estado,
            (t.fecha + t.hora) < (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires') AS pasado,
            JSON_BUILD_OBJECT('nombre', m.nombre, 'apellido', m.apellido) AS medico,
            e.nombre AS especialidad
        FROM turnos t
        JOIN medicos m ON m.id = t.medicoAsociado
        LEFT JOIN especialidades e ON e.id = m.especialidad
        WHERE t.pacienteAsociado = $1
        ORDER BY t.fecha DESC, t.hora DESC`,
        [idPaciente]
    );
    return result.rows;
}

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

export async function actualizarHistoriaClinica(id, historiaClinica) {
    const result = await db.query(
        `UPDATE pacientes SET historiaClinica = $2 WHERE id = $1
         RETURNING id, historiaClinica AS "historiaClinica"`,
        [id, historiaClinica]
    );
    return result.rows[0];
}

export async function crearEspecialidad({ nombre, descripcion, monto, duracion }) {
    const result = await db.query(`INSERT INTO especialidades 
        (nombre, descripcion, monto_consulta, duracion) 
        VALUES ($1, $2, $3, $4) RETURNING *`,
        [nombre, descripcion, monto, duracion]);
    return result.rows[0];
}


export async function eliminarTurno({idTurno}){
    const result = await db.query(`UPDATE turnos SET estado = 'cancelado', pacienteAsociado = NULL WHERE id = $1 AND estado = 'reservado' RETURNING *`,[idTurno]);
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

const COLUMNAS_MEDICO = `
    id, nombre, apellido, especialidad,
    TO_CHAR(fechaDeNacimiento, 'YYYY-MM-DD') AS "fechaDeNacimiento",
    mail
`;

export async function getMedico(id) {
    const result = await db.query(`SELECT ${COLUMNAS_MEDICO} FROM medicos WHERE id = $1`, [id]);
    return result.rows[0];
}

export async function crearMedico({ nombre, apellido, especialidad, fechaDeNacimiento, mail }) {
    const result = await db.query(
        `INSERT INTO medicos (nombre, apellido, especialidad, fechaDeNacimiento, mail)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLUMNAS_MEDICO}`,
        [nombre, apellido, especialidad, fechaDeNacimiento, mail]
    );
    return result.rows[0];
}

export async function actualizarMedico(id, { nombre, apellido, especialidad, fechaDeNacimiento, mail }) {
    const result = await db.query(
        `UPDATE medicos
         SET nombre = $1, apellido = $2, especialidad = $3, fechaDeNacimiento = $4, mail = $5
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
