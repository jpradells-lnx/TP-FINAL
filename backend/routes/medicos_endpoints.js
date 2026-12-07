import { Router } from "express";
import { parseId, validarMedico } from "../utils/validaciones.js";
import { getMedicosPorEspecialidad, existeMedico, getMedico, crearMedico, actualizarMedico, borrarMedico, getMedicos } from "../db/queries/medicos_query.js";
import { existeEspecialidad } from "../db/queries/especialidades_query.js";
import { getTurnosDeMedico } from "../db/queries/turnos_query.js";

const router = Router();

router.get("/", async (req, res) => {
    try {
        if (req.query.especialidad === undefined) {
            return res.json(await getMedicos());
        }

        const idEspecialidad = parseId(req.query.especialidad);

        if (!idEspecialidad) {
            return res.status(400).json({
                error: "Especialidad inválida"
            });
        }

        res.json(await getMedicosPorEspecialidad(idEspecialidad));

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: "No se pudieron obtener los médicos"
        });
    }
});

router.get("/:id/turnos", async (req, res) => {
    const idMedico = parseId(req.params.id);

    if (idMedico === null) {
        return res.status(400).json({ error: "ID de médico inválido" });
    }

    if (!(await existeMedico(idMedico))) {
        return res.status(404).json({ error: "Médico no encontrado" });
    }

    res.json(await getTurnosDeMedico(idMedico));
});

router.get("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID de médico inválido" });

    const medico = await getMedico(id);
    if (!medico) return res.status(404).json({ error: "Médico no encontrado" });

    res.json(medico);
});

router.post("/", async (req, res) => {
    const { nombre, apellido, especialidad, fechaDeNacimiento, mail } = req.body ?? {};
    const datos = validarMedico(nombre, apellido, especialidad, fechaDeNacimiento, mail);
    if (!datos) return res.status(400).json({ error: "Datos invalidos" });

    if (!(await existeEspecialidad(datos.especialidad))) {
        return res.status(404).json({ error: "Especialidad no encontrada" });
    }

    res.status(201).json(await crearMedico(datos));
});

router.patch("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID de médico inválido" });

    const { nombre, apellido, especialidad, fechaDeNacimiento, mail } = req.body ?? {};
    const datos = validarMedico(nombre, apellido, especialidad, fechaDeNacimiento, mail);
    if (!datos) return res.status(400).json({ error: "Datos invalidos" });

    if (!(await existeEspecialidad(datos.especialidad))) {
        return res.status(404).json({ error: "Especialidad no encontrada" });
    }

    const actualizado = await actualizarMedico(id, datos);
    if (!actualizado) return res.status(404).json({ error: "Médico no encontrado" });

    res.json(actualizado);
});

router.delete("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID de médico inválido" });

    const borrados = await borrarMedico(id);
    if (borrados === 0) return res.status(404).json({ error: "Médico no encontrado" });

    res.sendStatus(204);
});


export default router;
