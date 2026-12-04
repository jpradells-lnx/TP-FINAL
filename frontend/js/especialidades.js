// #region Estado
const contenedorEspecialidades = document.getElementById("especialidades");

let panelAbierto = null;
let cardAbierta = null;
// #endregion

// #region Formulario agregar / editar
function abrirFormEspecialidad(esp = null) {
    const editando = esp !== null;

    const modal = abrirModal(`
        <h2>${editando ? "Editar especialidad" : "Agregar especialidad"}</h2>
        <form id="form-esp">
            <label for="nombre">Nombre</label>
            <input id="nombre" name="nombre" type="text"
                placeholder="Nombre de la especialidad" required>

            <label for="descripcion">Descripción</label>
            <textarea id="descripcion" name="descripcion" rows="5"
                placeholder="Descripción de la especialidad" required></textarea>

            <label for="monto">Monto de la consulta</label>
            <input id="monto" name="monto" type="number" min="0"
                placeholder="Monto en pesos" required>

            <label for="duracion">Duración</label>
            <input id="duracion" name="duracion" type="number" min="10"
                placeholder="Duración en minutos" required>

            <p id="mensaje-esp" class="mensaje-turno error" role="status" hidden></p>
            <button type="submit" class="boton">${editando ? "Guardar cambios" : "Agregar"}</button>
            <button type="button" data-cerrar-modal class="boton boton-secundario">Cancelar</button>
        </form>
    `, { clase: "modal-login tarjeta-registro" });

    const form = modal.querySelector("#form-esp");
    const mensaje = modal.querySelector("#mensaje-esp");

    if (editando) {
        form.elements.nombre.value = esp.nombre;
        form.elements.descripcion.value = esp.descripcion ?? "";
        form.elements.monto.value = esp.monto_consulta;
        form.elements.duracion.value = esp.duracion;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        mensaje.hidden = true;
        const datos = Object.fromEntries(new FormData(form));

        try {
            const respuesta = await fetch(
                editando ? `${API_URL}/especialidades/${esp.id}` : `${API_URL}/especialidades`,
                {
                    method: editando ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(datos),
                }
            );
            if (!respuesta.ok) {
                mensaje.textContent = editando ? "No se pudo editar la especialidad" : "No se pudo agregar la especialidad";
                mensaje.hidden = false;
                return;
            }
            const especialidad = await respuesta.json();
            modal.close();

            if (editando) actualizarCard(especialidad);
            else agregarEspecialidad(especialidad);
        } catch (error) {
            mensaje.textContent = "No se pudo conectar con el servidor";
            mensaje.hidden = false;
            console.error(error);
        }
    });
}
// #endregion

// #region Panel de detalles
function cerrarPanel() {
    if (panelAbierto) panelAbierto.remove();
    if (cardAbierta) cardAbierta.classList.remove("card-seleccionada");
    panelAbierto = null;
    cardAbierta = null;
}

function ultimaCardDeLaFila(card) {
    const cards = [...contenedorEspecialidades.querySelectorAll(".card")];
    const fila = cards.filter((c) => c.offsetTop === card.offsetTop);
    return fila[fila.length - 1];
}

function ubicarPanel() {
    if (!panelAbierto) return;
    panelAbierto.remove();
    ultimaCardDeLaFila(cardAbierta).after(panelAbierto);
    const centroCard = cardAbierta.offsetLeft + cardAbierta.offsetWidth / 2;
    panelAbierto.style.setProperty("--flecha-x", `${centroCard - panelAbierto.offsetLeft}px`);
}

function abrirPanel(card, detalles) {
    if (card === cardAbierta) {
        cerrarPanel();
        return;
    }

    const panelAnterior = panelAbierto;
    if (cardAbierta) cardAbierta.classList.remove("card-seleccionada");

    panelAbierto = detalles;
    cardAbierta = card;
    card.classList.add("card-seleccionada");
    ubicarPanel();

    if (panelAnterior) {
        const topAntes = card.getBoundingClientRect().top;
        panelAnterior.remove();
        window.scrollBy(0, card.getBoundingClientRect().top - topAntes);
    }

    panelAbierto.scrollIntoView({ behavior: "smooth", block: "start" });
}
// #endregion

// #region Helpers de DOM
function crearParrafo(texto) {
    const p = document.createElement("p");
    p.innerText = texto;
    return p;
}

function crearDescripcion(descripcion) {
    const contenedor = document.createElement("div");
    contenedor.className = "descripcion";

    if (!descripcion) {
        contenedor.append(crearParrafo("Sin descripción"));
        return contenedor;
    }

    const [resumen, practicas] = descripcion.split("\n");

    const parrafoResumen = crearParrafo(resumen);
    parrafoResumen.className = "descripcion-resumen";
    contenedor.append(parrafoResumen);

    if (practicas) {
        const [titulo, lista] = practicas.split(":");

        const tituloPracticas = document.createElement("h3");
        tituloPracticas.className = "practicas-titulo";
        tituloPracticas.innerText = titulo;

        const ul = document.createElement("ul");
        ul.className = "practicas-lista";
        lista.replace(/\.$/, "").split(",").forEach((practica) => {
            const li = document.createElement("li");
            li.innerText = practica.trim();
            ul.append(li);
        });

        contenedor.append(tituloPracticas, ul);
    }

    return contenedor;
}

function crearDato(etiqueta, valor) {
    const dato = document.createElement("div");
    dato.className = "panel-dato";

    const spanEtiqueta = document.createElement("span");
    spanEtiqueta.className = "panel-dato-etiqueta";
    spanEtiqueta.innerText = etiqueta;

    const spanValor = document.createElement("span");
    spanValor.className = "panel-dato-valor";
    spanValor.innerText = valor;

    dato.append(spanEtiqueta, spanValor);
    return dato;
}

function crearMedicos(medicos) {
    const bloque = document.createElement("div");
    bloque.className = "panel-dato";

    const etiqueta = document.createElement("span");
    etiqueta.className = "panel-dato-etiqueta";
    etiqueta.innerText = "Médicos";
    bloque.append(etiqueta);

    if (medicos.length === 0) {
        const vacio = document.createElement("span");
        vacio.className = "sin-medicos";
        vacio.innerText = "Sin médicos asignados";
        bloque.append(vacio);
        return bloque;
    }

    const lista = document.createElement("ul");
    lista.className = "medicos-lista";
    medicos.forEach((m) => {
        const li = document.createElement("li");

        const avatar = document.createElement("span");
        avatar.className = "medico-avatar";
        avatar.innerText = `${m.nombre[0]}${m.apellido[0]}`;

        const nombreMedico = document.createElement("span");
        nombreMedico.innerText = `Dr/a. ${m.nombre} ${m.apellido}`;

        li.append(avatar, nombreMedico);
        lista.append(li);
    });
    bloque.append(lista);
    return bloque;
}
// #endregion

// #region Cards de especialidades
function agregarEspecialidad(especialidad) {
    const { id, nombre, descripcion, monto_consulta, duracion } = especialidad;
    const medicos = especialidad.medicos ?? especialidad.medicosdisponibles ?? [];

    const card = document.createElement("div");
    card.className = "card";
    card.id = `especialidad-${id}`;

    const cardNombre = document.createElement("p");
    cardNombre.className = "card-name";
    cardNombre.innerText = nombre;

    const detalles = document.createElement("div");
    detalles.className = "panel-detalles";

    const sacarTurno = document.createElement("button");
    sacarTurno.className = "panel-boton panel-boton-principal";
    sacarTurno.innerText = "Sacar turno con esta especialidad";
    sacarTurno.addEventListener("click", () => {
        sessionStorage.setItem("especialidad", id);
        window.location.href = "turnos.html";
    });

    const eliminarEspecialidad = document.createElement("button");
    eliminarEspecialidad.className = "panel-boton panel-boton-eliminar";
    eliminarEspecialidad.innerText = "Eliminar especialidad";
    eliminarEspecialidad.addEventListener("click", async () => { 
        try {
            const respuesta = await fetch(`${API_URL}/especialidades/${id}`, {
                method: "DELETE",
            });
            if (!respuesta.ok) throw new Error("No se pudo eliminar la especialidad");
            if (card === cardAbierta) cerrarPanel();
            card.remove();
        } catch (err) {
            alert(err.message);
        }})

    const editarEspecialidad = document.createElement("button");
    editarEspecialidad.className = "panel-boton panel-boton-editar";
    editarEspecialidad.innerText = "Editar especialidad";
    editarEspecialidad.addEventListener("click", () => {
        abrirFormEspecialidad({ id, nombre, descripcion, monto_consulta, duracion });
    });

    const encabezado = document.createElement("div");
    encabezado.className = "panel-encabezado";

    const titulo = document.createElement("h2");
    titulo.innerText = nombre;

    const cerrar = document.createElement("button");
    cerrar.className = "panel-cerrar";
    cerrar.innerText = "✕";
    cerrar.title = "Cerrar";
    cerrar.addEventListener("click", cerrarPanel);

    encabezado.append(titulo, cerrar);

    const cuerpo = document.createElement("div");
    cuerpo.className = "panel-cuerpo";

    const datos = document.createElement("div");
    datos.className = "panel-datos";
    datos.append(
        crearDato("Consulta", `$${Number(monto_consulta).toLocaleString("es-AR")}`),
        crearDato("Duración", `${duracion} min`),
        crearMedicos(medicos)
    );

    cuerpo.append(crearDescripcion(descripcion), datos);

    const acciones = document.createElement("div");
    acciones.className = "panel-acciones";
    acciones.append(eliminarEspecialidad, sacarTurno, editarEspecialidad);

    detalles.append(encabezado, cuerpo, acciones);

    cardNombre.addEventListener("click", () => abrirPanel(card, detalles));

    card.append(cardNombre);
    contenedorEspecialidades.appendChild(card);
}

function actualizarCard(especialidad) {
    cerrarPanel();
    const espVieja = document.getElementById(`especialidad-${especialidad.id}`);
    const siguiente = espVieja.nextElementSibling;
    espVieja.remove();

    agregarEspecialidad(especialidad);                      // la crea al final del contenedor
    const espNueva = contenedorEspecialidades.lastElementChild;
    contenedorEspecialidades.insertBefore(espNueva, siguiente); // la vuelve a su lugar
}
// #endregion

// #region Carga desde la API
async function cargarEspecialidades() {
    try {
        const respuesta = await fetch(`${API_URL}/especialidades`);
        if (!respuesta.ok) throw new Error("Error " + respuesta.status);

        const especialidades = await respuesta.json();
        contenedorEspecialidades.innerHTML = "";

        if (especialidades.length === 0) {
            contenedorEspecialidades.replaceChildren(crearParrafo("No hay especialidades cargadas."));
            return;
        }

        especialidades.forEach(agregarEspecialidad);
    } catch (err) {
        contenedorEspecialidades.replaceChildren(crearParrafo("No se pudieron cargar las especialidades."));
        console.error(err);
    }
}
// #endregion

// #region Inicialización
document.getElementById("agregarEsp").addEventListener("click", () => abrirFormEspecialidad());

window.addEventListener("resize", ubicarPanel);

document.addEventListener("click", (event) => {
    if (!panelAbierto) return;
    if (event.target.closest(".panel-detalles, .card")) return;
    cerrarPanel();
});

cargarEspecialidades();
// #endregion
