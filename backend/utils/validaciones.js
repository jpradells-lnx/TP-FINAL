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

// Valida fecha "YYYY-MM-DD" (existente y no pasada) y hora "HH:MM" dentro del horario
// de atención (08:00 a 18:00). Devuelve un mensaje de error o null si es válido.
export function validarFechaHoraTurno(fecha, hora) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha ?? "") || Number.isNaN(Date.parse(fecha))
        || new Date(fecha).toISOString().slice(0, 10) !== fecha) {
        return "Fecha inválida";
    }
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
    if (fecha < hoy) return "La fecha no puede ser pasada";

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora ?? "") || hora < "08:00" || hora > "18:00") {
        return "Hora inválida: el horario de atención es de 08:00 a 18:00";
    }
    return null;
}

const REGEX_NOMBRE = /^[\p{L}][\p{L} '-]{0,49}$/u;
const MAX_HISTORIA_CLINICA = 1000;
const EDAD_MINIMA = 3;
const MIN_CONTRA = 4;
const MAX_CONTRA = 12;
// Al menos una mayúscula, una minúscula, un número y un carácter especial (cualquier cosa que no sea letra ni número)
const REGEX_CONTRA = /^(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\d)(?=.*[^\p{L}\d]).+$/u;

// Devuelve un mensaje de error o null si es válida
export function validarContra(contra) {
    if (typeof contra !== "string" || contra.length < MIN_CONTRA || contra.length > MAX_CONTRA) {
        return `La contraseña debe tener entre ${MIN_CONTRA} y ${MAX_CONTRA} caracteres`;
    }
    if (!REGEX_CONTRA.test(contra)) {
        return "La contraseña debe tener al menos una mayúscula, una minúscula, un número y un carácter especial";
    }
    return null;
}

// Datos de un paciente (nombre y apellido ya sin espacios en los extremos).
// Devuelve un mensaje de error o null si son válidos.
export function validarDatosPersonales(nombre, apellido, fechaDeNacimiento) {
    if (!REGEX_NOMBRE.test(nombre)) return "Nombre inválido";
    if (!REGEX_NOMBRE.test(apellido)) return "Apellido inválido";

    if (typeof fechaDeNacimiento !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fechaDeNacimiento)) {
        return "Fecha de nacimiento inválida";
    }
    const [anio, mes, dia] = fechaDeNacimiento.split("-").map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) {
        return "Fecha de nacimiento inválida";
    }
    if (fecha > new Date()) return "La fecha de nacimiento no puede ser futura";

    const fechaEdadMinima = new Date();
    fechaEdadMinima.setFullYear(fechaEdadMinima.getFullYear() - EDAD_MINIMA);
    if (fecha > fechaEdadMinima) return `El paciente debe tener al menos ${EDAD_MINIMA} años`;

    return null;
}

// Devuelve un mensaje de error o null. Una historia vacía (null) es válida.
export function validarHistoriaClinica(historiaClinica) {
    if (historiaClinica && historiaClinica.length > MAX_HISTORIA_CLINICA) {
        return `La historia clínica no puede superar los ${MAX_HISTORIA_CLINICA} caracteres`;
    }
    return null;
}
