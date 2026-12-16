import { Router } from "express";
import { parseDni, parseId, validarContra, validarDatosPersonales, validarHistoriaClinica } from "../utils/validaciones.js";
import { getPacientePorDni, getPacientePorId, getPacienteLogin, crearPaciente, actualizarHistoriaClinica, getPacientes, borrarPaciente, actualizarPaciente } from "../db/queries/pacientes_query.js";
import { getTurnosDePaciente, cancelarTurno } from "../db/queries/turnos_query.js";

const router = Router();

router.get("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({error: "ID inválido"});

    try {
        const paciente = await getPacientePorId(id);
        if (!paciente) return res.status(404).json({error: "Paciente no encontrado"});
        return res.json(paciente);
    } catch (error) {
        console.error(error);
        return res.status(500).json({error: "No se pudo obtener el paciente"});
    }
});

router.get("/:id/turnos", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID inválido" });

    try {
        const paciente = await getPacientePorId(id);
        if (!paciente) return res.status(404).json({ error: "Paciente no encontrado" });
        return res.json(await getTurnosDePaciente(id));
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudieron obtener los turnos" });
    }
});

router.patch("/:id/historia", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID inválido" });

    const { historiaClinica } = req.body ?? {};
    if (typeof historiaClinica !== "string") {
        return res.status(400).json({ error: "Historia clínica inválida" });
    }
    const historiaLimpia = historiaClinica.trim() || null;
    const errorHistoria = validarHistoriaClinica(historiaLimpia);
    if (errorHistoria) return res.status(400).json({ error: errorHistoria });

    try {
        const paciente = await actualizarHistoriaClinica(id, historiaLimpia);
        if (!paciente) return res.status(404).json({ error: "Paciente no encontrado" });
        return res.json(paciente);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo actualizar la historia clínica" });
    }
});

router.post("/login", async (req, res) => {
    const { dni, contra } = req.body ?? {};

    const dniPaciente = parseDni(dni);
    if (dniPaciente === null || typeof contra !== "string" || contra.length === 0) {
        return res.status(400).json({ error: "DNI o contraseña inválidos" });
    }

    try {
        const paciente = await getPacienteLogin(dniPaciente, contra);
        if (!paciente) {
            return res.status(401).json({ error: "DNI o contraseña incorrectos" });
        }
        return res.json(paciente);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo iniciar sesión" });
    }
});

router.post("/", async (req, res) => {
    const { dni, contra, nombre, apellido, fechaDeNacimiento, historiaClinica } = req.body ?? {};

    const dniPaciente = parseDni(dni);
    if (dniPaciente === null) {
        return res.status(400).json({ error: "DNI inválido" });
    }

    const errorContra = validarContra(contra);
    if (errorContra) return res.status(400).json({ error: errorContra });

    const nombreLimpio = typeof nombre === "string" ? nombre.trim() : "";
    const apellidoLimpio = typeof apellido === "string" ? apellido.trim() : "";
    const errorDatos = validarDatosPersonales(nombreLimpio, apellidoLimpio, fechaDeNacimiento);
    if (errorDatos) return res.status(400).json({ error: errorDatos });

    if (historiaClinica != null && typeof historiaClinica !== "string") {
        return res.status(400).json({ error: "Historia clínica inválida" });
    }
    const historiaLimpia = historiaClinica?.trim() || null;
    const errorHistoria = validarHistoriaClinica(historiaLimpia);
    if (errorHistoria) return res.status(400).json({ error: errorHistoria });

    try {
        const paciente = await getPacientePorDni(dniPaciente);
        if (paciente) {
            return res.status(409).json({ error: "Ya existe un paciente registrado con ese DNI" });
        }

        const nuevoPaciente = await crearPaciente({
            dni: dniPaciente,
            contra,
            nombre: nombreLimpio,
            apellido: apellidoLimpio,
            fechaDeNacimiento,
            historiaClinica: historiaLimpia
        });

        // 201 porque estamos creando un nuevo recurso en la base de datos
        return res.status(201).json({
            mensaje: "Paciente registrado correctamente",
            paciente: nuevoPaciente
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo registrar al paciente" });
    }
});

router.patch("/turnos/:id", async (req, res) => {
    const idTurno = parseId(req.params.id);

    if (idTurno === null) {
        return res.status(400).json({ error: "ID inválido" });
    }

    const turnoCancelado = await cancelarTurno({ idTurno });
    if (!turnoCancelado) {
        const error = "No se pudo cancelar el turno";
        return res.status(409).json({ error });
    }
    return res.status(200).json({
        mensaje: "Turno cancelado correctamente"
    });
});

// endpoint para listar todos los pacientes (excepto el admin)
router.get("/", async (req, res) => {
    try {
        const pacientes = await getPacientes();
        return res.status(200).json(pacientes);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo obtener la lista de usuarios" });
    }
});

// endpoint para eliminar un usuario de la lista en "Gestión de usuarios"
router.delete("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID inválido" });

    try {
        const paciente = await borrarPaciente({ idPaciente: id });
        if (!paciente) return res.status(404).json({ error: "Paciente no encontrado" });
        return res.sendStatus(204);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo eliminar el paciente" });
    }
});

// endpoint para editar un usuario de la lista en "Gestión de usuarios"
router.patch("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID inválido" });

    const { nombre, apellido, fechaDeNacimiento } = req.body ?? {};
    const nombreLimpio = typeof nombre === "string" ? nombre.trim() : "";
    const apellidoLimpio = typeof apellido === "string" ? apellido.trim() : "";
    const errorDatos = validarDatosPersonales(nombreLimpio, apellidoLimpio, fechaDeNacimiento);
    if (errorDatos) return res.status(400).json({ error: errorDatos });

    try {
        const paciente = await actualizarPaciente({
            idPaciente: id,
            nombre: nombreLimpio,
            apellido: apellidoLimpio,
            fechaDeNacimiento
        });
        if (!paciente) return res.status(404).json({ error: "Paciente no encontrado" });
        return res.status(200).json({ mensaje: "Paciente editado correctamente" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "No se pudo editar el paciente" });
    }
});

export default router;
