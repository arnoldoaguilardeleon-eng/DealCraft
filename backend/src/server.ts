import { createApp } from "./app.js";
import { createPool } from "./config/database.js";
import { env } from "./config/env.js";
import { createPostgresOptionRepository } from "./repositories/postgresOptionRepository.js";
import { createPostgresQuoteRepository } from "./repositories/postgresQuoteRepository.js";
import { createPostgresSolutionRepository } from "./repositories/postgresSolutionRepository.js";

const pool = createPool(env.databaseUrl);

createApp(
  createPostgresSolutionRepository(pool),
  createPostgresOptionRepository(pool),
  createPostgresQuoteRepository(pool),
).listen(env.port, (error) => {
  if (error) {
    console.error(`No se pudo iniciar: ${error.message}`);
    process.exit(1);
  }
  console.log(`API de DealCraft en http://localhost:${env.port}`);
});
