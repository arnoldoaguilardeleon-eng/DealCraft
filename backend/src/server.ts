import { createApp } from "./app.js";
import { env } from "./config/env.js";

createApp().listen(env.port, (error) => {
  if (error) {
    console.error(`No se pudo iniciar: ${error.message}`);
    process.exit(1);
  }
  console.log(`API de DealCraft en http://localhost:${env.port}`);
});
