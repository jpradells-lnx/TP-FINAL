import { Router } from "express";
import { parseId, parseDni, validarFechaHoraTurno } from "../utils/validaciones.js";
import { getPacientePorDni } from "../db/queries/pacientes_query.js";
import { existeMedico } from "../db/queries/medicos_query.js";
import { reservarTurno, getTurnosAdmin, crearTurno, getTurno, actualizarTurno, borrarTurno } from "../db/queries/turnos_query.js";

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

router.get("/admin", async (req, res) => {
    try {
        res.json(await getTurnosAdmin());
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al obtener los turnos" });
    }
});

// Body: { idMedico, fecha: "YYYY-MM-DD", hora: "HH:MM" }
// Crea un turno libre para el médico. Horario de atención: de 08:00 a 18:00.
router.post('/admin', async (req, res) => {
    const { idMedico, fecha, hora } = req.body ?? {};

    const medico = parseId(idMedico);
    if (medico === null) return res.status(400).json({ error: "ID de médico inválido" });

    const errorFechaHora = validarFechaHoraTurno(fecha, hora);
    if (errorFechaHora) return res.status(400).json({ error: errorFechaHora });

    try {
        if (!(await existeMedico(medico))) return res.status(404).json({ error: "Médico no encontrado" });

        const turno = await crearTurno({ idMedico: medico, fecha, hora });
        if (!turno) return res.status(409).json({ error: "El médico ya tiene un turno en esa fecha y hora" });

        res.status(201).json(turno);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al crear el turno" });
    }
});

// Body: { fecha: "YYYY-MM-DD", hora: "HH:MM" }
// Cambia la fecha y hora de un turno. No se pueden editar turnos ya reservados.
router.patch("/admin/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID de turno inválido" });

    const { fecha, hora } = req.body ?? {};
    const errorFechaHora = validarFechaHoraTurno(fecha, hora);
    if (errorFechaHora) return res.status(400).json({ error: errorFechaHora });

    try {
        const actual = await getTurno(id);
        if (!actual) return res.status(404).json({ error: "Turno no encontrado" });
        if (actual.estado === "reservado") {
            return res.status(409).json({ error: "No se puede editar un turno ya reservado" });
        }

        const turno = await actualizarTurno({ idTurno: id, fecha, hora });
        if (!turno) return res.status(409).json({ error: "El médico ya tiene un turno en esa fecha y hora" });

        res.json(turno);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al editar el turno" });
    }
});

// Borra un turno. No se pueden borrar turnos reservados: primero hay que cancelarlos.
router.delete("/admin/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID de turno inválido" });

    try {
        const actual = await getTurno(id);
        if (!actual) return res.status(404).json({ error: "Turno no encontrado" });
        if (actual.estado === "reservado") {
            return res.status(409).json({ error: "No se puede eliminar un turno reservado" });
        }

        if ((await borrarTurno(id)) === 0) return res.status(409).json({ error: "No se pudo eliminar el turno" });

        res.sendStatus(204);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al eliminar el turno" });
    }
});

export default router;
