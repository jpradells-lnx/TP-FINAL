const paciente = usuarioLogueado();
const MAX_HISTORIA_CLINICA = 1000;
let historiaActual = null;

function mostrar(id, texto) {
    const elemento = document.getElementById(id);
    if (elemento) elemento.textContent = texto;
}

// "2004-05-17" -> "17/05/2004"
function formatearFecha(fecha) {
    const [anio, mes, dia] = fecha.split("-");
    return `${dia}/${mes}/${anio}`;
}

function calcularEdad(fecha) {
    const [anio, mes, dia] = fecha.split("-").map(Number);
    const hoy = new Date();
    let edad = hoy.getFullYear() - anio;
    // Si todavía no cumplió años este año, le restamos uno
    if (hoy.getMonth() + 1 < mes || (hoy.getMonth() + 1 === mes && hoy.getDate() < dia)) {
        edad--;
    }
    return edad;
}

function mostrarHistoria() {
    mostrar("historiaClinica", historiaActual ?? "No tenés historia clínica cargada.");

    document.getElementById("historiaClinica")
        .classList.add("historia-personal");
}

async function cargarDatos() {
    try {
        const respuesta = await fetch(`${API_URL}/pacientes/${paciente.id}`);
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mostrar("pregunta", datos.error ?? "No se pudieron cargar tus datos");
            return;
        }

        const nombre = paciente.nombre;
        const apellido = paciente.apellido;
        const nombreFormateado = nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase();
        const apellidoFormateado = apellido.charAt(0).toUpperCase() + apellido.slice(1).toLowerCase();
        mostrar("pregunta", `¿Cómo te sentís hoy, ${nombreFormateado}?`);
        mostrar("datoNombre", nombreFormateado);
        mostrar("datoApellido", apellidoFormateado);
        mostrar("datoDni", datos.dni);
        mostrar("datoFechaNacimiento", formatearFecha(datos.fecha_nacimiento));
        mostrar("datoEdad", `${calcularEdad(datos.fecha_nacimiento)} años`);
        mostrar("datoId", datos.id);
        historiaActual = datos.historia_clinica;
        mostrarHistoria();
    } catch (error) {
        mostrar("pregunta", "No se pudo conectar con el servidor");
        console.error(error);
    }
}

function agregarTurnoPaciente(contenedor, turno) {
    const { id, fecha, hora, estado, pasado, medico, especialidad } = turno;

    const cardTurno = document.createElement("div");
    cardTurno.className = "cardTurno";
    // Los turnos que ya pasaron (o cancelados) se muestran desactivados
    if (pasado) cardTurno.classList.add("turno-pasado");

    const cardFecha = document.createElement("h2");
    cardFecha.innerText = formatearFecha(fecha);

    const cardHora = document.createElement("p");
    cardHora.className = "cardHora";
    cardHora.innerText = `Hora: ${hora}`;

    const cardEspecialidad = document.createElement("p");
    cardEspecialidad.innerText = especialidad ?? "Sin especialidad";

    const cardMedico = document.createElement("p");
    cardMedico.innerText = `${medico.nombre} ${medico.apellido}`;

    const cardEstado = document.createElement("p");
    cardEstado.className = `estado-turno estado-${estado}`;
    cardEstado.innerText = estado;
    
    const detallesTurno = document.createElement("div");
    detallesTurno.className = "card-detallesTurno";
   
    const contenedorEstado = document.createElement("div");
    contenedorEstado.className = "contenedor-estado";
    contenedorEstado.appendChild(cardEstado);

    if (!pasado && estado === "reservado") {
        const botonCancelar = document.createElement("button");
        botonCancelar.innerText = "Cancelar Turno";
        botonCancelar.className = "boton-cancelar";
        botonCancelar.type = "button";

        botonCancelar.addEventListener("click", async () => {
            const cancelado = await cancelarTurno(id);

            if (cancelado) {
                cardEstado.innerText = "cancelado";
                cardEstado.className = "estado-turno estado-cancelado";
                botonCancelar.remove();
            }
        });
        contenedorEstado.appendChild(botonCancelar);
    }

    detallesTurno.append(cardFecha, cardHora, cardEspecialidad, cardMedico, contenedorEstado);
    cardTurno.append(detallesTurno);
    contenedor.appendChild(cardTurno);
}

async function cargarTurnos() {
    const contenedor = document.getElementById("turnosPaciente");

    if (!contenedor) return;

    try {
        const respuesta = await fetch(`${API_URL}/pacientes/${paciente.id}/turnos`);
        const turnos = await respuesta.json();

        if (!respuesta.ok) {
            contenedor.textContent = turnos.error ?? "No se pudieron cargar tus turnos";
            return;
        }
        if (turnos.length === 0) {
            contenedor.innerHTML = `
                <p class="sin-turnos">
                    Todavía no sacaste ningún turno.
                </p>
            `;
            return;
        }

        contenedor.replaceChildren();
        turnos.forEach((turno) => agregarTurnoPaciente(contenedor, turno));
    } catch (error) {
        contenedor.textContent = "No se pudo conectar con el servidor";
        console.error(error);
    }
}

if (document.getElementById("pregunta")) {
    if (paciente) {
        cargarDatos();
        cargarTurnos();
    } else {
        window.location.href = "index.html";
    }
}

const botonEditarHistoria = document.getElementById("editHistoria");
if (botonEditarHistoria) {
    botonEditarHistoria.addEventListener("click", () => {
        const modal = abrirModal(`
            <h2>Agregar a la historia clínica</h2>
            <form id="formHistoria">
                <textarea name="historia" id="textoHistoria" rows="5"
                          placeholder="Escribí lo que querés agregar..." required></textarea>
                <p id="mensajeHistoria" class="mensaje-turno error" role="status" hidden></p>
                <button type="submit" class="boton">Agregar</button>
                <button type="button" data-cerrar-modal class="boton boton-secundario">Cancelar</button>
            </form>
        `, { clase: "modal-login tarjeta-registro" });

        const mensaje = modal.querySelector("#mensajeHistoria");

        modal.querySelector("#formHistoria").addEventListener("submit", async (e) => {
            e.preventDefault();
            mensaje.hidden = true;

            const nuevo = modal.querySelector("#textoHistoria").value.trim();
            if (!nuevo) return;

            const historiaNueva = historiaActual ? `${historiaActual}\n${nuevo}` : nuevo;
            if (historiaNueva.length > MAX_HISTORIA_CLINICA) {
                mensaje.textContent = `La historia clínica no puede superar los ${MAX_HISTORIA_CLINICA} caracteres`;
                mensaje.hidden = false;
                return;
            }

            try {
                const respuesta = await fetch(`${API_URL}/pacientes/${paciente.id}/historia`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ historiaClinica: historiaNueva })
                });
                const datos = await respuesta.json().catch(() => ({}));
                if (!respuesta.ok) {
                    mensaje.textContent = datos.error ?? "No se pudo guardar la historia clínica";
                    mensaje.hidden = false;
                    return;
                }
                historiaActual = datos.historia_clinica;
                mostrarHistoria();
                modal.close();
            } catch (error) {
                mensaje.textContent = "No se pudo conectar con el servidor";
                mensaje.hidden = false;
                console.error(error);
            }
        });
    });
}

async function cancelarTurno(idTurno) {
    try {
        const respuesta = await fetch(`${API_URL}/pacientes/turnos/${idTurno}`, {
            method: "PATCH"
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            alert(datos.error);
            return false;
        }

        return true;

    } catch (err) {
        console.error(err);
        alert("No se pudo cancelar el turno");
        return false;
    }
}