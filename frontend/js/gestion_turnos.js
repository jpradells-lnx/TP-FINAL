// Muestra todos los turnos de todos los pacientes, para el admin
async function cargarTurnos() {
    const lista = document.getElementById("lista-turnos");
    try {
        const res = await fetch(`${API_URL}/reservas/admin`);
        if (!res.ok) throw new Error();
        const turnos = await res.json();

        lista.innerHTML = "";
        for (const t of turnos) {
            const item = document.createElement("div");
            item.className = "turno-card";

            const agregar = (texto, clase) => {
                const el = document.createElement("span");
                el.textContent = texto;
                el.className = clase;
                item.appendChild(el);
            };

            const [anio, mes, dia] = t.fecha.split("-");
            agregar(`${dia}/${mes}/${anio} - ${t.hora}`, "turno-fecha");
            agregar(t.medico, "turno-medico");
            agregar(t.paciente ?? "Sin paciente", "turno-paciente");
            agregar(t.estado, `turno-estado ${t.estado}`);

            const editar = document.createElement("button");
            editar.type = "button";
            editar.className = "medico-boton turno-editar";
            editar.textContent = "✎";
            editar.title = "Editar turno";
            editar.addEventListener("click", () => editarTurno(t));
            item.appendChild(editar);

            const eliminar = document.createElement("button");
            eliminar.type = "button";
            eliminar.className = "medico-boton medico-boton-eliminar turno-eliminar";
            eliminar.textContent = "✕";
            eliminar.title = "Eliminar turno";
            eliminar.addEventListener("click", () => eliminarTurno(t));
            item.appendChild(eliminar);

            lista.appendChild(item);
        }
    } catch {
        lista.textContent = "No se pudieron cargar los turnos";
    }
}

async function eliminarTurno(turno) {
    const [anio, mes, dia] = turno.fecha.split("-");
    if (!confirm(`¿Eliminar el turno del ${dia}/${mes}/${anio} a las ${turno.hora} con ${turno.medico}?`)) return;

    try {
        const res = await fetch(`${API_URL}/reservas/admin/${turno.id}`, { method: "DELETE" });
        if (!res.ok) {
            const { error } = await res.json().catch(() => ({}));
            throw new Error(error ?? "No se pudo eliminar el turno");
        }
        cargarTurnos();
    } catch (err) {
        alert(err.message);
    }
}

// turno: { id, fecha, hora, estado, medico, paciente } tal como lo devuelve GET /reservas/admin
function editarTurno(turno) {
    const modal = abrirModal(`
        <h2>Editar turno</h2>
        <form id="form-turno-edit">
            <label for="medico">Médico</label>
            <input id="medico" name="medico" type="text" disabled>

            <label for="fecha">Fecha</label>
            <input id="fecha" name="fecha" type="date" required>

            <label for="hora">Hora</label>
            <input id="hora" name="hora" type="time" min="08:00" max="18:00" required>

            <p id="mensaje-turno" class="mensaje-turno error" role="status" hidden></p>
            <button type="submit" class="boton">Guardar cambios</button>
            <button type="button" data-cerrar-modal class="boton boton-secundario">Cancelar</button>
        </form>
    `, { clase: "modal-login tarjeta-registro" });

    const form = modal.querySelector("#form-turno-edit");

    form.elements.medico.value = turno.medico;
    form.elements.fecha.value = turno.fecha;
    form.elements.hora.value = turno.hora;

    const mensaje = modal.querySelector("#mensaje-turno");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        mensaje.hidden = true;

        try {
            const res = await fetch(`${API_URL}/reservas/admin/${turno.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fecha: form.elements.fecha.value,
                    hora: form.elements.hora.value,
                }),
            });
            if (!res.ok) {
                const { error } = await res.json().catch(() => ({}));
                mensaje.textContent = error ?? "No se pudo editar el turno";
                mensaje.hidden = false;
                return;
            }
            modal.close();
            cargarTurnos();
        } catch (error) {
            mensaje.textContent = "No se pudo conectar con el servidor";
            mensaje.hidden = false;
            console.error(error);
        }
    });
}

const botonAgregar = document.getElementById("btn-add");

function abrirFormTurno() {
    const modal = abrirModal(`
        <h2>Agregar turno</h2>
        <form id="form-turno">
            <label for="especialidad">Especialidad</label>
            <select id="especialidad" name="especialidad" required disabled>
                <option value="">Cargando especialidades...</option>
            </select>

            <label for="idMedico">Médico</label>
            <select id="idMedico" name="idMedico" required disabled>
                <option value="">Elegí una especialidad</option>
            </select>

            <label for="fecha">Fecha</label>
            <input id="fecha" name="fecha" type="date" required>

            <label for="hora">Hora</label>
            <input id="hora" name="hora" type="time" min="08:00" max="18:00" required>

            <p id="mensaje-turno" class="mensaje-turno error" role="status" hidden></p>
            <button type="submit" class="boton">Agregar</button>
            <button type="button" data-cerrar-modal class="boton boton-secundario">Cancelar</button>
        </form>
    `, { clase: "modal-login tarjeta-registro" });

    const form = modal.querySelector("#form-turno");
    const mensaje = modal.querySelector("#mensaje-turno");
    const selectEsp = form.elements.especialidad;
    const selectMed = form.elements.idMedico;

    form.elements.fecha.min = new Date().toISOString().slice(0, 10);

    function mostrarError(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = false;
    }

    (async () => {
        try {
            const res = await fetch(`${API_URL}/especialidades`);
            if (!res.ok) throw new Error("Error " + res.status);
            const especialidades = await res.json();
            selectEsp.replaceChildren(new Option("Elegí una especialidad", ""));
            especialidades.forEach((esp) => selectEsp.append(new Option(esp.nombre, esp.id)));
            selectEsp.disabled = false;
        } catch (error) {
            selectEsp.replaceChildren(new Option("No se pudieron cargar", ""));
            mostrarError("No se pudieron cargar las especialidades");
            console.error(error);
        }
    })();

    // Al elegir especialidad se cargan sus médicos
    selectEsp.addEventListener("change", async () => {
        mensaje.hidden = true;
        selectMed.disabled = true;
        if (!selectEsp.value) {
            selectMed.replaceChildren(new Option("Elegí una especialidad", ""));
            return;
        }
        selectMed.replaceChildren(new Option("Cargando médicos...", ""));
        try {
            const res = await fetch(`${API_URL}/medicos?especialidad=${selectEsp.value}`);
            if (!res.ok) throw new Error("Error " + res.status);
            const medicos = await res.json();
            selectMed.replaceChildren(new Option("Elegí un médico", ""));
            medicos.forEach((m) => selectMed.append(new Option(`${m.nombre} ${m.apellido}`, m.id)));
            selectMed.disabled = false;
        } catch (error) {
            selectMed.replaceChildren(new Option("No se pudieron cargar", ""));
            mostrarError("No se pudieron cargar los médicos");
            console.error(error);
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        mensaje.hidden = true;

        try {
            const res = await fetch(`${API_URL}/reservas/admin`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    idMedico: selectMed.value,
                    fecha: form.elements.fecha.value,
                    hora: form.elements.hora.value,
                }),
            });
            if (!res.ok) {
                const { error } = await res.json().catch(() => ({}));
                mostrarError(error ?? "No se pudo agregar el turno");
                return;
            }
            modal.close();
            cargarTurnos();
        } catch (error) {
            mostrarError("No se pudo conectar con el servidor");
            console.error(error);
        }
    });
}

botonAgregar.addEventListener("click", abrirFormTurno);

cargarTurnos();