const usuario = usuarioLoggeado();

if (!usuario || usuario.rol !== "admin") {
    window.location.replace("index.html");
}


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