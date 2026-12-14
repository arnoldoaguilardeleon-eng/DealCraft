import { createApp } from "./app.js";
import { createPool } from "./config/database.js";
import { env } from "./config/env.js";
import { createPostgresSolutionRepository } from "./repositories/postgresSolutionRepository.js";

const repository = createPostgresSolutionRepository(createPool(env.databaseUrl));

createApp(repository).listen(env.port, (error) => {
  if (error) {
    console.error(`No se pudo iniciar: ${error.message}`);
    process.exit(1);
  }
  console.log(`API de DealCraft en http://localhost:${env.port}`);
});
