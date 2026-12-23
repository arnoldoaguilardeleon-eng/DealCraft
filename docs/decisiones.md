# Decisiones de diseño

Cada decisión: qué se eligió y por qué.

1. **Dinero en centavos enteros.** Evita errores de punto flotante. El total se valida como entero seguro.
2. **El backend es la autoridad.** El frontend solo envía la selección (y `users`); precios, reglas y totales los calcula y revalida el servidor. Cualquier campo extra (por ejemplo un precio) se rechaza con `400`.
3. **Unidad de cobro como dato estructurado.** `billingUnit` (`per_user` / `per_organization`) vive en la base, el tipo de TypeScript y el frontend. `licenseType` queda como texto comercial; la unidad real nunca se deduce de ese texto.
4. **Valores no permitidos fallan en voz alta.** Si la base devuelve una unidad fuera de la lista, el repositorio lanza error (500) en vez de publicar un dato dudoso.
5. **No se editan migraciones aplicadas.** El error de Flux se corrigió con la migración 003 (idempotente), no reescribiendo la 002.
6. **Las funciones de dominio son puras.** `validateConfiguration` y `calculateQuote` no tocan base de datos ni HTTP; se prueban sin infraestructura.
7. **La cotización guardada es una foto.** `quote_lines` copia nombre, precio y cantidad y no referencia `solution_options`: cambiar el catálogo después no altera una cotización emitida. Los subtotales no se guardan, se derivan de las partidas para que nunca las contradigan.
8. **Guardar es transaccional.** Cabecera y partidas se insertan en una transacción: o se guarda todo o nada.
9. **Ids de cotización UUID.** No son adivinables en secuencia; un id que no es UUID responde `404` sin consultar la base.
10. **Pruebas contra PostgreSQL real son opcionales.** Se activan con `DEALCRAFT_TEST_DATABASE_URL` y usan esquemas temporales; sin la variable se omiten explícitamente. Lo verificado con simulaciones se documenta como tal.
11. **Arquitectura mínima.** Repositorio → servicio → controlador, con una implementación en memoria para pruebas y desarrollo sin base.
12. **DealCraft y Aether son proyectos separados.** DealCraft es el producto (configurador y cotizador); la IA será una capa posterior y opcional dentro de él, y nunca decide precios, módulos ni reglas. DealCraft no depende de Aether y no se mezclan sus planes.
13. **Estados de cotización.** Solo `draft` → `sent` → `accepted`; lo demás responde `409`. El `UPDATE` exige el estado anterior para que no ganen dos peticiones. Limitación: sin autenticación, cualquiera con el id puede cambiar el estado.
