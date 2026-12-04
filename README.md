# Turnos Médicos

Trabajo práctico final de la materia Introducción al Desarrollo de Software (cátedra Camejo).

Sistema para sacar turnos médicos: los pacientes se registran, inician sesión, eligen especialidad y reservan o cancelan turnos.

El sistema también admite administradores, que pueden modificar las especialidades y los médicos.

## Cómo levantar todo

Desde la raíz del repo, copiá el archivo de ejemplo de variables de entorno y cambiá la contraseña (`POSTGRES_PASSWORD`):

```bash
cp .env.example .env
```

El archivo `.env` no se sube a git: ahí van el usuario, la contraseña y el nombre de la base. Lo usan tanto la base como el backend.

Después, levantá la base, el backend y el frontend juntos:

```bash
docker compose up --build
```

- Front: [http://localhost:8080](http://localhost:8080) (el inicio es `index.html`; también están `registro.html`, `turnos.html`, `especialidades.html` y `personal.html`)
- Back: [http://localhost:3000/api](http://localhost:3000/api)

Si la base ya existía y cambiaste los `.sql` (`backend/db/schemas.sql` o `backend/db/seeds.sql`), no se vuelven a cargar. Lo mismo pasa si cambiás el usuario o la contraseña en el `.env`. Para empezar de cero:

```bash
docker compose down -v
```

Eso borra el volumen con los datos, y la próxima vez se vuelven a crear las tablas y los datos iniciales.

## Levantar cada parte por separado

En todos los casos necesitás el `.env` en la raíz (ver arriba).

### Base de datos

```bash
docker compose up db -d
```

Queda en `localhost:5432`, con el usuario, la contraseña y el nombre de base del `.env`. Para frenarla: `docker compose stop db`.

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

El front le pega al back en `http://localhost:3000/api` (configurado en `frontend/js/config.js`), así que el backend tiene que estar levantado.
