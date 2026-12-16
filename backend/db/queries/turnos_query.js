import { db } from "../pool.js";

export async function getTurnosDeMedico(idMedico) {
    const result = await db.query(`
        SELECT
            t.id,
            TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(t.hora, 'HH24:MI') AS hora,
            t.estado
        FROM turnos t
        WHERE t.medico_asociado = $1
        AND (t.estado = 'libre' OR t.estado = 'cancelado')
        AND (t.fecha + t.hora) > (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
        ORDER BY t.fecha, t.hora`,
        [idMedico]
    );
    return result.rows;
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
        JOIN medicos m ON m.id = t.medico_asociado
        LEFT JOIN especialidades e ON e.id = m.especialidad
        WHERE t.paciente_asociado = $1
        ORDER BY t.fecha DESC, t.hora DESC`,
        [idPaciente]
    );
    return result.rows;
}

// Busca y reserva en una sola query el primer turno libre y futuro que cumpla los filtros:
// siempre la especialidad, y opcionalmente un médico y/o un turno puntual.
// FOR UPDATE SKIP LOCKED evita que dos pedidos simultáneos reserven el mismo turno.
export async function reservarTurno({ idPaciente, idEspecialidad, idMedico, idTurno }) {
    const result = await db.query(`
        WITH elegido AS (
            SELECT t.id
            FROM turnos t
            JOIN medicos m ON m.id = t.medico_asociado
            WHERE (t.estado = 'libre' OR t.estado = 'cancelado')
              AND m.especialidad = $2
              AND ($3::INT IS NULL OR m.id = $3)
              AND ($4::INT IS NULL OR t.id = $4)
              AND (t.fecha + t.hora) > (NOW() AT TIME ZONE 'America/Argentina/Buenos_Aires')
            ORDER BY t.fecha, t.hora
            LIMIT 1
            FOR UPDATE OF t SKIP LOCKED
        )
        UPDATE turnos t
        SET estado = 'reservado', paciente_asociado = $1
        FROM elegido e, medicos m
        WHERE t.id = e.id AND m.id = t.medico_asociado
        RETURNING
            t.id,
            TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(t.hora, 'HH24:MI') AS hora,
            JSON_BUILD_OBJECT('id', m.id, 'nombre', m.nombre, 'apellido', m.apellido) AS medico`,
        [idPaciente, idEspecialidad, idMedico ?? null, idTurno ?? null]
    );
    return result.rows[0];
}

export async function cancelarTurno({idTurno}){
    const result = await db.query(`UPDATE turnos SET estado = 'libre', paciente_asociado = NULL WHERE id = $1 AND estado = 'reservado' RETURNING *`,[idTurno]);
    return result.rows[0];
}

// query para obtener todos los turnos para poder gestionarlos desde admin
export async function getTurnosAdmin() {
    const result = await db.query(`
        SELECT
            t.id,
            TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(t.hora, 'HH24:MI') AS hora,
            t.estado,
            m.nombre || ' ' || m.apellido AS medico,
            p.nombre || ' ' || p.apellido AS paciente
        FROM turnos t
        JOIN medicos m ON m.id = t.medico_asociado
        LEFT JOIN pacientes p ON p.id = t.paciente_asociado
        ORDER BY t.fecha, t.hora`
    );
    return result.rows;
}

// Crea un turno libre. Devuelve undefined si el médico ya tiene un turno en esa fecha y hora.
export async function crearTurno({ idMedico, fecha, hora }) {
    const result = await db.query(`
        INSERT INTO turnos (hora, fecha, estado, medico_asociado)
        SELECT $1, $2, 'libre', $3
        WHERE NOT EXISTS (
            SELECT 1 FROM turnos
            WHERE medico_asociado = $3 AND fecha = $2 AND hora = $1
        )
        RETURNING
            id,
            TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(hora, 'HH24:MI') AS hora,
            estado`,
        [hora, fecha, idMedico]
    );
    return result.rows[0];
}

export async function getTurno(idTurno) {
    const result = await db.query(`SELECT id, estado FROM turnos WHERE id = $1`, [idTurno]);
    return result.rows[0];
}

// Cambia fecha y hora de un turno. Devuelve undefined si no existe
// o si el médico ya tiene otro turno en esa fecha y hora.
export async function actualizarTurno({ idTurno, fecha, hora }) {
    const result = await db.query(`
        UPDATE turnos t
        SET fecha = $2, hora = $3
        WHERE t.id = $1
          AND NOT EXISTS (
              SELECT 1 FROM turnos o
              WHERE o.medico_asociado = t.medico_asociado
                AND o.fecha = $2 AND o.hora = $3 AND o.id <> t.id
          )
        RETURNING
            t.id,
            TO_CHAR(t.fecha, 'YYYY-MM-DD') AS fecha,
            TO_CHAR(t.hora, 'HH24:MI') AS hora,
            t.estado`,
        [idTurno, fecha, hora]
    );
    return result.rows[0];
}

// Borra un turno que no esté reservado. Devuelve la cantidad de filas borradas.
export async function borrarTurno(idTurno) {
    const result = await db.query(
        "DELETE FROM turnos WHERE id = $1 AND estado <> 'reservado'",
        [idTurno]
    );
    return result.rowCount;
}
