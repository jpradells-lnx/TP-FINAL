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

        info.append(nombre, dni);
        li.append(info);
        lista.append(li);
    });
}

cargarUsuarios();