import pg from "pg";

export const db = new pg.Pool(
    process.env.DATABASE_URL ? 
    {
        connectionString: process.env.DATABASE_URL
    } :
    {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || process.env.POSTGRES_PORT) || 5432,
    user: process.env.DB_USER || process.env.POSTGRES_USER || "postgres",
    password: process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD || "postgres",
    database: process.env.DB_NAME || process.env.POSTGRES_DB || "turnos_medicos"
});

db.on("error", (err) => {
    console.error("Error en la conexion con la base: ", err.message);
});