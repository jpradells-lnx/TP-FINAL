const usuario = usuarioLoggeado();

if (!usuario || usuario.rol !== "admin") {
    window.location.replace("index.html");
}

