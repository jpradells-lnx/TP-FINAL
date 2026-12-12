import { agregarPaciente } from "./registro.js";
const lista = document.getElementById("lista-usuarios");

async function cargarUsuarios() {
    const res = await fetch(`${API_URL}/pacientes`);
    const usuarios = await res.json();

    lista.innerHTML = "";

    if (usuarios.length === 0) {
        const vacio = document.createElement("li");
        vacio.className = "usuarios-vacio";
        vacio.textContent = "Todavía no hay usuarios registrados.";
        lista.append(vacio);
        return;
    }

    usuarios.forEach((u) => {
        const li = document.createElement("li");
        li.className = "usuario-item";

        const info = document.createElement("div");
        info.className = "usuario-info";

        const nombre = document.createElement("span");
        nombre.className = "usuario-nombre";
        nombre.textContent = `${u.nombre} ${u.apellido}`;

        const dni = document.createElement("span");
        dni.className = "usuario-dni";
        dni.textContent = `DNI ${u.dni}`;

        const fechaNacimiento = document.createElement("span");
        fechaNacimiento.className = "usuario-fecha-nacimiento";
        fechaNacimiento.textContent = `Fecha de nacimiento: ${u.fecha_nacimiento}`;

        const botonEliminar = document.createElement("button");
        botonEliminar.className = "usuario-eliminar";
        botonEliminar.textContent = "Eliminar";
        botonEliminar.addEventListener("click", async () => {
            if (confirm(`¿Estás seguro de eliminar al usuario ${u.nombre} ${u.apellido}?`)) {
                await eliminarUsuario(u.id);
                cargarUsuarios();
            }
        });
        const botonEditar = document.createElement("button");
        botonEditar.type = "button";
        botonEditar.className = "usuario-editar";
        botonEditar.textContent = "Editar";
        botonEditar.addEventListener("click", () => abrirEdicion(u));

        const acciones = document.createElement("div");
        acciones.className = "usuario-acciones";

        acciones.append(botonEliminar, botonEditar);

        info.append(nombre, dni, fechaNacimiento);
        li.append(info, acciones);
        lista.append(li);
    });
}

const botonUsu = document.getElementById("btn-usuario");

botonUsu.addEventListener("click", abrirFormUsuario);

function abrirFormUsuario() {
    const modal = document.createElement("dialog");
    modal.className = "modal modal-login tarjeta-registro modal-agregar-usuario";
    modal.innerHTML = `
    <h2>Agregar usuario</h2>

    <form id="formAgregarUsuario">

        <div class="campo">
            <label>DNI</label>
            <input name="dni" maxlength="8" required>
        </div>

        <div class="campo">
            <label>Fecha de nacimiento</label>
            <input name="fechaNacimiento" type="date" required>
        </div>

        <div class="campo">
            <label>Nombre</label>
            <input name="nombre" required>
        </div>

        <div class="campo">
            <label>Apellido</label>
            <input name="apellido" required>
        </div>

        <div class="campo campo-completo">
            <label>Contraseña</label>
            <input name="contra" type="password" required>
        </div>

        <div class="campo campo-completo">
            <label>Historia clínica</label>
            <textarea name="historiaClinica"></textarea>
        </div>

        <p id="mensajeAgregarUsuario" class="campo-completo"></p>

        <div class="modal-acciones campo-completo">
            <button type="submit" class="boton">
                Agregar
            </button>

            <button type="button" class="boton boton-secundario"
                data-cerrar-modal>
                Cancelar
            </button>
        </div>

    </form>
`;
    document.body.appendChild(modal);
    modal.showModal();

    const form = modal.querySelector("form");

    modal.querySelector("[data-cerrar-modal]")
        .addEventListener("click", () => modal.close());

    modal.addEventListener("close", () => modal.remove());

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const agregado = await agregarPaciente(
            form.dni.value,
            form.contra.value,
            form.nombre.value,
            form.apellido.value,
            form.fechaNacimiento.value,
            form.historiaClinica.value,
            "mensajeAgregarUsuario",
            "formAgregarUsuario"
        );

        if (agregado) {
        cargarUsuarios();

        setTimeout(() => {
            modal.close();
        }, 2000);
    }
    });
}

async function eliminarUsuario(id) {
    const res = await fetch(`${API_URL}/pacientes/${id}`, {
        method: "DELETE"
    });
    if (!res.ok) {
        const error = await res.json();
        alert(error.error ?? "No se pudo eliminar al usuario");
        return;
    }
}

const dialog = document.getElementById("dialog-editar-usuario");
const form = document.getElementById("form-editar-usuario");
let usuarioEditando = null;

function abrirEdicion(u) {

    usuarioEditando = u;
    form.nombre.value = u.nombre;
    form.apellido.value = u.apellido;
    form.fechaNacimiento.value = u.fecha_nacimiento;
    dialog.showModal();
}

document.getElementById("cancelar-edicion").addEventListener("click", () => dialog.close());

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/pacientes/${usuarioEditando.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            nombre: form.nombre.value.trim(),
            apellido: form.apellido.value.trim(),
            fechaNacimiento: form.fechaNacimiento.value,
        }),
    });

    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error ?? "No se pudo actualizar el usuario");
        return;
    }

    dialog.close();
    cargarUsuarios();
});

cargarUsuarios();
agregarUsuario();