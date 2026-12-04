# Turnos Médicos

Trabajo práctico final de la materia Introducción al Desarrollo de Software (cátedra Camejo).

Sistema para sacar turnos médicos: los pacientes se registran, inician sesión, eligen especialidad y reservan o cancelan turnos.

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

## Alternativa: levantar el back en local

Si preferís correr el backend en tu máquina (por ejemplo, para usar `npm run dev` y que se reinicie al guardar), también necesitás el `.env` en la raíz. Después levantá solo la base:

```bash
cp .env.example .env
docker compose up db -d
```

Después, en otra terminal:

```bash
cd backend
npm install
npm run dev
```

`npm run dev` lee el `.env` de la raíz (hace falta Node 20.6 o más nuevo).

El back queda en [http://localhost:3000/api](http://localhost:3000/api). El front lo podés abrir con Live Server, o también con `docker compose up frontend`.
