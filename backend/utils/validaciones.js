export const ESTADOS_TURNO = ["libre", "reservado", "cancelado"];

export function parseId(textId){
    const id = Number(textId);

    if (!Number.isInteger(id) || id < 1) return null;

    return id;
}

// DNI: exactamente 8 dígitos. Devuelve el número o null si no es válido.
export function parseDni(textDni) {
    const texto = String(textDni ?? "");
    if (!/^[0-9]{8}$/.test(texto)) return null;
    return Number(texto);
}

export function validarEspecialidad(nombre, descripcion, monto_consulta, duracion) {
    if (!nombre?.trim() || !descripcion?.trim()) return null;
    // El form manda los saltos de línea como \r\n: se guardan como \n para que cuenten un carácter
    const descripcionLimpia = descripcion.trim().replace(/\r\n/g, "\n");
    if (nombre.trim().length > 50 || descripcionLimpia.length > 1000) return null;
    const monto = Number(monto_consulta);
    const dur = Number(duracion);
    if (!Number.isInteger(monto) || monto < 0) return null;
    if (!Number.isInteger(dur) || dur < 10) return null;
    return { nombre: nombre.trim(), descripcion: descripcionLimpia, monto, duracion: dur};
};

// Fecha "YYYY-MM-DD" válida y anterior a hoy
function esFechaPasada(texto) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto ?? "")) return false;
    const [anio, mes, dia] = texto.split("-").map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    // Descarta fechas inexistentes como 2001-02-30 (Date las "corre" al mes siguiente)
    if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return false;
    return fecha < new Date();
}

export function validarMedico(nombre, apellido, especialidad, fechaDeNacimiento, mail) {
    if (!nombre?.trim() || !apellido?.trim()) return null;
    if (nombre.trim().length > 50 || apellido.trim().length > 50) return null;

    const idEspecialidad = parseId(especialidad);
    if (idEspecialidad === null) return null;

    if (!esFechaPasada(fechaDeNacimiento)) return null;

    const mailLimpio = mail?.trim() || null;
    if (mailLimpio && (mailLimpio.length > 50 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailLimpio))) return null;

    return {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        especialidad: idEspecialidad,
        fechaDeNacimiento,
        mail: mailLimpio,
    };
}
