# Base de datos (PostgreSQL)

## Tablas

| Tabla | Contenido |
|---|---|
| `solutions` | Catálogo. Incluye `billing_unit` (`per_user` / `per_organization`) |
| `solution_options` | Módulos adicionales de cada solución, con precio y unidad de cobro |
| `option_rules` | Reglas entre módulos: `requires` (dependencia) y `excludes` (exclusión mutua) |
| `quotes` | Cotizaciones guardadas: solución, estado, usuarios, total mensual, fecha |
| `quote_lines` | Partidas de cada cotización (copia histórica: nombre, precio, cantidad, total) |

## Migraciones y seeds

Archivos en `backend/database/`. **Una migración ya aplicada nunca se edita**: si hay que corregir algo, se agrega una nueva.

| Archivo | Qué hace |
|---|---|
| `migrations/001_create_solutions.sql` | Tabla `solutions` |
| `migrations/002_create_options_and_rules.sql` | `billing_unit` en `solutions`, `solution_options` y `option_rules` |
| `migrations/003_fix_solution_billing_units.sql` | Corrige la unidad de Flux en bases donde la 002 no encontró filas (idempotente) |
| `migrations/004_create_quotes.sql` | `quotes` y `quote_lines` |
| `seeds/solutions.sql` | Soluciones, con `billing_unit` explícito (idempotente) |
| `seeds/options.sql` | Módulos y reglas de Nova CRM (idempotente) |

### Instalación nueva

Orden: migraciones 001, 002, 003, 004; luego seeds `solutions.sql` y `options.sql`.

```bash
psql -U dealcraft_app -h localhost -d dealcraft -f backend/database/migrations/001_create_solutions.sql
psql -U dealcraft_app -h localhost -d dealcraft -f backend/database/migrations/002_create_options_and_rules.sql
psql -U dealcraft_app -h localhost -d dealcraft -f backend/database/migrations/003_fix_solution_billing_units.sql
psql -U dealcraft_app -h localhost -d dealcraft -f backend/database/migrations/004_create_quotes.sql
psql -U dealcraft_app -h localhost -d dealcraft -f backend/database/seeds/solutions.sql
psql -U dealcraft_app -h localhost -d dealcraft -f backend/database/seeds/options.sql
```

### Instalación existente

Aplica solo las migraciones que falten (por ejemplo la 003 y la 004). Los seeds se pueden repetir sin duplicar filas.

## Estado en la base real de desarrollo

Se lleva a mano (aún no hay herramienta de migraciones): anota aquí qué migración aplicaste y cuándo.

| Migración | Aplicada en la base `dealcraft` |
|---|---|
| 001, 002 | Sí (15/dic/2026) |
| 003 | Pendiente de confirmar |
| 004 | Pendiente |
