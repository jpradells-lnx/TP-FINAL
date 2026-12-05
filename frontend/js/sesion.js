function usuarioLoggeado() {
    return JSON.parse(localStorage.getItem("paciente"));
}

function abrirModalLogin(alIniciar = () => { window.location.href = "personal.html"; }) {
    const modal = abrirModal(`
        <h2>Iniciá sesión</h2>
        <form id="formLogin">
            <label for="dniLogin">DNI</label>
            <input type="text" id="dniLogin" inputmode="numeric" pattern="[0-9]{8}" maxlength="8"
                   placeholder="8 números, sin puntos" required>
            <label for="contraLogin">Contraseña</label>
            <input type="password" id="contraLogin" maxlength="12"
                   placeholder="Ingresa tu contraseña" required>
            <p id="mensajeLogin" class="mensaje-turno error" role="status" hidden></p>
            <button type="submit" class="boton">Ingresar</button>
            <button type="button" data-cerrar-modal class="boton boton-secundario">Cancelar</button>
            <p class="modal-login-registro">¿No tenés cuenta? <a href="registro.html">Registrate</a></p>
        </form>
    `, { clase: "modal-login tarjeta-registro" });

    const mensaje = modal.querySelector("#mensajeLogin");

    modal.querySelector("#formLogin").addEventListener("submit", async (e) => {
        e.preventDefault();
        const dni = modal.querySelector("#dniLogin").value;
        const contra = modal.querySelector("#contraLogin").value;
        mensaje.hidden = true;

        try {
            const respuesta = await fetch(`${API_URL}/pacientes/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ dni, contra })
            });
            const datos = await respuesta.json().catch(() => ({}));
            if (!respuesta.ok) {
                mensaje.textContent = datos.error ?? "No se pudo iniciar sesión";
                mensaje.hidden = false;
                return;
            }
           localStorage.setItem("paciente", JSON.stringify(datos));
            modal.close();

            console.log("Rol recibido:", datos.rol);


            if (datos.rol === "admin") {
                window.location.href = "admin.html";
            } else {
                alIniciar(datos);
            }
        } catch (error) {
            mensaje.textContent = "No se pudo conectar con el servidor";
            mensaje.hidden = false;
            console.error(error);
        }
    });

    return modal;
}

const linkYo = document.getElementById("linkYo");

if (linkYo) {
    linkYo.addEventListener("click", (e) => {
        const usuario = usuarioLoggeado();

        if (usuario?.rol === "admin") {
            e.preventDefault();
            window.location.href = "admin.html";
            return;
        }

        if (usuario) return;

        e.preventDefault();
        abrirModalLogin();
    });
}

const botonCerrar = document.getElementById("cerrarSesion");

if (botonCerrar) {
    botonCerrar.addEventListener("click", () => {
        localStorage.removeItem("paciente");
        window.location.href = "index.html";
    });
}

// páginas que solo puede ver el admin
const PAGINAS_ADMIN = ["/admin.html", "/gestion_turnos.html", "/gestion_usuarios.html"];

const usuarioActual = usuarioLoggeado();
const enPaginaAdmin = PAGINAS_ADMIN.some((p) =>
    window.location.pathname.endsWith(p)
);

// admin: si está fuera de sus páginas, lo mando al panel
if (usuarioActual?.rol === "admin" && !enPaginaAdmin) {
    window.location.replace("admin.html");
}

// no admin (o sin sesión): no puede entrar a páginas de admin
if (usuarioActual?.rol !== "admin" && enPaginaAdmin) {
    window.location.replace("index.html");
}