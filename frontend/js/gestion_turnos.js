// Muestra todos los turnos de todos los pacientes, para el admin
async function cargarTurnos() {
  const lista = document.getElementById('lista-turnos');
  try {
    const res = await fetch(`${API_URL}/reservas/admin`);
    if (!res.ok) throw new Error();
    const turnos = await res.json();

    lista.innerHTML = '';
    for (const t of turnos) {
    const item = document.createElement('div');
    item.className = 'turno-card';

    const agregar = (texto, clase) => {
        const el = document.createElement('span');
        el.textContent = texto;
        el.className = clase;
        item.appendChild(el);
    };

    const [anio, mes, dia] = t.fecha.split('-');
    agregar(`${dia}/${mes}/${anio} - ${t.hora}`, 'turno-fecha');
    agregar(t.medico, 'turno-medico');
    agregar(t.paciente ?? 'Sin paciente', 'turno-paciente');
    agregar(t.estado, `turno-estado ${t.estado}`);

    lista.appendChild(item);
}
  } catch {
    lista.textContent = 'No se pudieron cargar los turnos';
  }
}

cargarTurnos();