import { Router } from "express";
import { parseId, parseDni } from "../utils/validaciones.js";
import { getPacientePorDni } from "../db/queries/pacientes_query.js";
import { existeMedico } from "../db/queries/medicos_query.js";
import { reservarTurno, getTurnosAdmin, agregarTurno } from "../db/queries/turnos_query.js";

const router = Router();

// Body: { dni, especialidad, medico?, turno? }
// Sin médico: reserva el primer turno libre de la especialidad.
// Con médico: el primer turno libre de ese médico, o el turno indicado.
router.post("/", async (req, res) => {
    const { dni, especialidad, medico, turno } = req.body ?? {};

    const dniPaciente = parseDni(dni);
    if (dniPaciente === null) return res.status(400).json({ error: "DNI inválido" });

    const idEspecialidad = parseId(especialidad);
    if (idEspecialidad === null) return res.status(400).json({ error: "ID de especialidad inválido" });

    const idMedico = medico == null || medico === "" ? null : parseId(medico);
    if (idMedico === null && medico != null && medico !== "") {
        return res.status(400).json({ error: "ID de médico inválido" });
    }

    const idTurno = turno == null || turno === "" ? null : parseId(turno);
    if (idTurno === null && turno != null && turno !== "") {
        return res.status(400).json({ error: "ID de turno inválido" });
    }

    const paciente = await getPacientePorDni(dniPaciente);
    if (!paciente) return res.status(404).json({ error: "No hay ningún paciente registrado con ese DNI" });

    const reservado = await reservarTurno({ idPaciente: paciente.id, idEspecialidad, idMedico, idTurno });
    if (!reservado) {
        const error = idTurno
            ? "El turno elegido ya no está disponible"
            : idMedico
                ? "Este médico no tiene turnos disponibles"
                : "No hay turnos disponibles para esta especialidad";
        return res.status(409).json({ error });
    }
    res.status(201).json({ ...reservado, paciente });
});

router.get('/admin', async (req, res) => {
  try {
    res.json(await getTurnosAdmin());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener los turnos' });
  }
});

// Body: { idMedico, fecha: "YYYY-MM-DD", hora: "HH:MM" }
// Crea un turno libre para el médico. Horario de atención: de 08:00 a 18:00.
router.post('/admin', async (req, res) => {
    const { idMedico, fecha, hora } = req.body ?? {};

    const medico = parseId(idMedico);
    if (medico === null) return res.status(400).json({ error: "ID de médico inválido" });

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha ?? "") || Number.isNaN(Date.parse(fecha))
        || new Date(fecha).toISOString().slice(0, 10) !== fecha) {
        return res.status(400).json({ error: "Fecha inválida" });
    }
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
    if (fecha < hoy) return res.status(400).json({ error: "La fecha no puede ser pasada" });

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora ?? "") || hora < "08:00" || hora > "18:00") {
        return res.status(400).json({ error: "Hora inválida: el horario de atención es de 08:00 a 18:00" });
    }

    try {
        if (!(await existeMedico(medico))) return res.status(404).json({ error: "Médico no encontrado" });

        const turno = await agregarTurno({ idMedico: medico, fecha, hora });
        if (!turno) return res.status(409).json({ error: "El médico ya tiene un turno en esa fecha y hora" });

        res.status(201).json(turno);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear el turno" });
    }
});

export default router;
