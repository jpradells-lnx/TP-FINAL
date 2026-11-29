function abrirModal(contenido, { clase = "" } = {}) {
    const modal = document.createElement("dialog");
    modal.className = `modal ${clase}`.trim();

    if (typeof contenido === "string") {
        modal.innerHTML = contenido;
    } else {
        modal.append(contenido);
    }

    modal.addEventListener("click", (e) => {
        if (e.target === modal || e.target.closest("[data-cerrar-modal]")) modal.close();
    });
    modal.addEventListener("close", () => modal.remove());

    document.body.appendChild(modal);
    modal.showModal();
    return modal;
}
