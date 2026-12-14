import pg from "pg";

export function createPool(connectionString: string) {
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 3000 });
  // Sin este manejador, una conexión inactiva que se cae tumbaría el proceso.
  pool.on("error", (error) => console.error("Error en el pool de PostgreSQL:", error.message));
  return pool;
}
