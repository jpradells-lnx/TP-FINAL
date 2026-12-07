import { Router } from "express";
import { parseId, validarEspecialidad } from "../utils/validaciones.js";
import { getEspecialidades, getEspecialidad, borrarEspecialidad, crearEspecialidad, actualizarEspecialidad } from "../db/queries/especialidades_query.js";

const router = Router();

router.get("/", async (req, res) => {
    try {
        const especialidades = await getEspecialidades();
        res.json(especialidades);
    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: "No se pudieron obtener las especialidades"
        });
    }
});

router.get("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID de especialidad inválido" });

    const especialidad = await getEspecialidad(id);
    if (!especialidad) return res.status(404).json({ error: "Especialidad no encontrada" });

    res.json(especialidad);
});

router.delete("/:id", async (req, res) => {
    const id = parseId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            error: "ID de especialidad inválido"
        });
    }

    try {
        const borradas = await borrarEspecialidad(id);

        if (borradas === 0) {
            return res.status(404).json({
                error: "Especialidad no encontrada"
            });
        }

        res.sendStatus(204);

    } catch (err) {
        console.error(err);
        res.status(500).json({
            error: "No se pudo eliminar la especialidad"
        });
    }
});
router.post("/", async (req, res) => {
    console.log(req.body)
    const { nombre, descripcion, monto, duracion } = req.body;
    const datos = validarEspecialidad(nombre, descripcion, monto, duracion);
    if (!datos) return res.status(400).json({error: "Datos invalidos"});

    try {
        res.status(201).json(await crearEspecialidad(datos));
    } catch (err) {
        console.error(err);
        res.status(500).json({error: "Error al crear especialidad"});
    }
});

router.patch("/:id", async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: "ID de especialidad inválido" });

    const { nombre, descripcion, monto, duracion } = req.body;
    const datos = validarEspecialidad(nombre, descripcion, monto, duracion);
    if (!datos) return res.status(400).json({ error: "Datos invalidos" });

    try {
        const actualizada = await actualizarEspecialidad(id, datos);
        if (!actualizada) return res.status(404).json({ error: "Especialidad no encontrada" });
        res.json(await getEspecialidad(id));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error al editar especialidad" });
    }
});

export default router;
