# Turnos Médicos

Trabajo práctico final de la materia Introducción al Desarrollo de Software (cátedra Camejo).

Sistema para sacar turnos médicos: los pacientes se registran, inician sesión, eligen especialidad y reservan o cancelan turnos.

El sistema también admite administradores, que pueden gestionar las especialidades, los médicos, los turnos y los usuarios.

## Deploy

La aplicación está desplegada en Render y se puede usar desde este link: [https://tp-final-front.onrender.com/index.html](https://tp-final-front.onrender.com/index.html)

El backend también está en Render, en [https://tp-final-f622.onrender.com/api](https://tp-final-f622.onrender.com/api). Si estuvo un rato sin usarse, el primer pedido puede tardar.

## Requisitos

- Docker con Docker Compose (v2, el comando `docker compose`). Con eso alcanza para levantar todo: la imagen del backend ya trae Node (`node:24-alpine`), y la base y el front usan las imágenes de Postgres y nginx.
- Solo si querés correr el backend en tu máquina, sin Docker: Node 20.6 o más nuevo.

## Cómo levantar todo

Desde la raíz del repo, copiá el archivo de ejemplo de variables de entorno y cambiá la contraseña (`POSTGRES_PASSWORD`):

```bash
cp .env.example .env
```

El archivo `.env` no se sube a git: ahí van el usuario, la contraseña y el nombre de la base, y los puertos que se usan en tu máquina (`POSTGRES_PORT`, `BACKEND_PORT` y `FRONTEND_PORT`). Lo usan tanto la base como el backend.

Si algún puerto ya está ocupado (por ejemplo, porque tenés otro Postgres corriendo en el 5432), cambialo en el `.env`. Si cambiás `BACKEND_PORT`, cambiá también la URL en `frontend/js/config.js`, porque el front no lee el `.env`. Los links de abajo usan los puertos por defecto.

Después, levantá la base, el backend y el frontend juntos:

```bash
docker compose up --build
```

- Front: [http://localhost:8080](http://localhost:8080) (el inicio es `index.html`; también están `registro.html`, `turnos.html`, `especialidades.html` y `personal.html`, y para el administrador `admin.html`, `gestion_usuarios.html` y `gestion_turnos.html`)
- Back: [http://localhost:3000/api](http://localhost:3000/api)

Si la base ya existía y cambiaste los `.sql` (`backend/db/schemas.sql` o `backend/db/seeds.sql`), no se vuelven a cargar. Lo mismo pasa si cambiás el usuario o la contraseña en el `.env`. Para empezar de cero:

```bash
docker compose down -v
```

Eso borra el volumen con los datos, y la próxima vez se vuelven a crear las tablas y los datos iniciales.

Para empezar de cero y levantar todo de nuevo en un solo paso (ojo: borra todos los datos cargados y vuelve a los datos iniciales):

```bash
docker compose down -v && docker compose up --build -d
```

Con `-d` queda corriendo en segundo plano: para ver los logs usá `docker compose logs -f`, y para frenarlo, `docker compose down`.

## Levantar cada parte por separado

En todos los casos necesitás el `.env` en la raíz (ver arriba).

### Base de datos

```bash
docker compose up db -d
```

Queda en `localhost:5432` (o el `POSTGRES_PORT` del `.env`), con el usuario, la contraseña y el nombre de base del `.env`. Para frenarla: `docker compose stop db`.

### Backend

Con Docker (si la base no está levantada, la levanta también):

```bash
docker compose up --build backend
```

O en tu máquina, por ejemplo para usar `npm run dev` y que se reinicie al guardar (con la base ya levantada):

```bash
cd backend
npm install
npm run dev
```

`npm run dev` lee el `.env` de la raíz (hace falta Node 20.6 o más nuevo).

En los dos casos el back queda en [http://localhost:3000/api](http://localhost:3000/api).

### Frontend

Con Docker:

```bash
docker compose up frontend
```

Queda en [http://localhost:8080](http://localhost:8080). También podés abrir la carpeta `frontend` con Live Server.

Cuando se abre en `localhost` o `127.0.0.1`, el front le pega al back en `http://localhost:3000/api`, así que el backend tiene que estar levantado. Desde cualquier otra dirección usa el backend desplegado en Render. Las dos URLs están en `frontend/js/config.js`.

## Datos iniciales

La primera vez que se crea la base se cargan `backend/db/schemas.sql` (las tablas) y `backend/db/seeds.sql` (los datos de prueba):

- **9 especialidades**, con descripción, precio de la consulta y duración del turno. Oftalmología queda sin médicos a propósito.
- **15 médicos**, repartidos entre las otras especialidades.
- **1 administrador**, definido en `backend/db/seeds.sql`.
- **16 pacientes** con datos inventados. La contraseña de cada uno es su nombre en minúscula, sin tildes, seguido de `123`; por ejemplo, DNI `30111222` y contraseña `martina123`.
- **71 turnos** entre el 18/11/2026 y el 30/12/2026: 52 libres, 14 reservados, 3 atendidos y 2 cancelados.

## Endpoints

Todos empiezan con `/api` y devuelven JSON. Están agrupados según el archivo de `backend/routes/` donde se definen.

### Pacientes

`backend/routes/pacientes_endpoints.js`

| Método | Ruta | Qué hace |
| --- | --- | --- |
| POST | `/api/pacientes` | Registra un paciente (`dni`, `contra`, `nombre`, `apellido`, `fechaDeNacimiento`, `historiaClinica`) |
| POST | `/api/pacientes/login` | Inicia sesión (`dni`, `contra`) |
| GET | `/api/pacientes` | Lista los pacientes (sin el administrador) |
| GET | `/api/pacientes/:id` | Devuelve los datos de un paciente |
| PATCH | `/api/pacientes/:id` | Edita un paciente (`nombre`, `apellido`, `fechaDeNacimiento`) |
| DELETE | `/api/pacientes/:id` | Elimina un paciente y libera sus turnos reservados |
| PATCH | `/api/pacientes/:id/historia` | Modifica la historia clínica (`historiaClinica`) |
| GET | `/api/pacientes/:id/turnos` | Lista los turnos de un paciente |
| PATCH | `/api/pacientes/turnos/:id` | Cancela un turno reservado |

### Médicos

`backend/routes/medicos_endpoints.js`

| Método | Ruta | Qué hace |
| --- | --- | --- |
| GET | `/api/medicos?especialidad=:id` | Lista los médicos de una especialidad |
| GET | `/api/medicos/:id` | Devuelve un médico |
| POST | `/api/medicos` | Crea un médico (`nombre`, `apellido`, `especialidad`, `fechaDeNacimiento`, `mail` opcional) |
| PATCH | `/api/medicos/:id` | Edita un médico (mismos campos que el POST) |
| DELETE | `/api/medicos/:id` | Elimina un médico y sus turnos |
| GET | `/api/medicos/:id/turnos` | Lista los turnos disponibles (libres o cancelados) de un médico |

### Especialidades

`backend/routes/especialidades_endpoints.js`

| Método | Ruta | Qué hace |
| --- | --- | --- |
| GET | `/api/especialidades` | Lista las especialidades |
| GET | `/api/especialidades/:id` | Devuelve una especialidad |
| POST | `/api/especialidades` | Crea una especialidad (`nombre`, `descripcion`, `monto`, `duracion`) |
| PATCH | `/api/especialidades/:id` | Modifica una especialidad (mismos campos) |
| DELETE | `/api/especialidades/:id` | Borra una especialidad, con sus médicos y turnos |

### Reservas

`backend/routes/reservas_endpoints.js`

| Método | Ruta | Qué hace |
| --- | --- | --- |
| POST | `/api/reservas` | Reserva un turno (`dni`, `especialidad`, `medico` opcional, `turno` opcional) |
| GET | `/api/reservas/admin` | Lista todos los turnos, con médico y paciente |
| POST | `/api/reservas/admin` | Crea un turno libre (`idMedico`, `fecha`, `hora`) |
| PATCH | `/api/reservas/admin/:id` | Cambia la fecha y hora de un turno no reservado (`fecha`, `hora`) |
| DELETE | `/api/reservas/admin/:id` | Borra un turno no reservado |

Las fechas van como `AAAA-MM-DD` y las horas como `HH:MM`, entre las 08:00 y las 18:00.

## Estructura

```
.
├── docker-compose.yml     # base, backend y frontend
├── .env.example           # variables de entorno de ejemplo (copiar a .env)
├── backend/
│   ├── Dockerfile
│   ├── app.js             # servidor Express: monta las rutas bajo /api
│   ├── routes/            # un archivo de endpoints por recurso
│   │   ├── especialidades_endpoints.js
│   │   ├── medicos_endpoints.js
│   │   ├── pacientes_endpoints.js
│   │   └── reservas_endpoints.js
│   ├── db/
│   │   ├── pool.js        # conexión a Postgres
│   │   ├── queries/       # consultas SQL, un archivo por entidad
│   │   │   ├── especialidades_query.js
│   │   │   ├── medicos_query.js
│   │   │   ├── pacientes_query.js
│   │   │   └── turnos_query.js
│   │   ├── schemas.sql    # tablas
│   │   └── seeds.sql      # datos iniciales
│   └── utils/
│       └── validaciones.js
└── frontend/
    ├── index.html         # página de inicio
    ├── registro.html      # registro de pacientes
    ├── turnos.html        # sacar turno
    ├── especialidades.html # ver, agregar y editar especialidades
    ├── personal.html      # perfil del paciente y sus turnos
    ├── admin.html         # panel del administrador: especialidades y médicos
    ├── gestion_usuarios.html # alta, edición y baja de pacientes
    ├── gestion_turnos.html # alta, edición y baja de turnos
    ├── styles.css
    └── js/                # scripts de las páginas, más config.js (URL del API), sesion.js (login) y modal.js
```
Capturas de Pantalla de su funcionamiento:
![alt text](img/image.png)
![alt text](img/image-1.png)
![alt text](img/image-2.png)
![alt text](img/image-3.png)
