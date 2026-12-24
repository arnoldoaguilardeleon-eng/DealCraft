# Progreso de DealCraft

Última actualización: 22/dic/2026.

DealCraft es un configurador y cotizador de soluciones empresariales para pymes que necesitan un CRM o un ERP (proyecto educativo, datos ficticios).
La IA, cuando llegue, será una capa que se añade **después** del producto base; el backend y la base de datos seguirán siendo la fuente de verdad.
**Aether** (antes AgentLab) es otro proyecto, independiente y fuera del alcance de DealCraft: DealCraft no depende de él.
Stack: React + TypeScript + Vite · Node + TypeScript + Express · PostgreSQL · Node Test Runner.

## Hecho

| # | Incremento | Resultado |
|---|---|---|
| 1 | Catálogo | `GET /api/solutions` y React; soluciones en PostgreSQL; las inactivas no se publican |
| 2 | Detalle | `GET /api/solutions/:id` (404 si no existe o está inactiva) |
| 3 | Reglas del configurador | Función pura `validateConfiguration` con reglas `requires` y `excludes` |
| 4 | Endpoint de validación | `POST /api/solutions/:id/configurations/validate` (las 8 combinaciones de Nova CRM) |
| 5 | Configurador en React | Página con módulos y mensajes de validación que vienen del backend |
| 6 | Unidad de cobro | `billingUnit` de PostgreSQL al frontend; migración 003 corrige instalaciones existentes |
| 7 | Cotizador | `POST /api/solutions/:id/quotes` y total en pantalla; precios solo del servidor |
| 8 | Atajos en la raíz | `npm run dev` levanta backend y frontend juntos |
| 9 | Cotizaciones guardadas | `POST /api/quotes` y `GET /api/quotes/:id`; migración 004 (estado `draft`) |
| 10 | Guardar y consultar cotizaciones desde React | Botón «Guardar cotización» en el configurador y página `/quotes/:id`; usa los endpoints del #9 sin cambios en el backend |
| 11 | Cambio de estado | `PATCH /api/quotes/:id/status` (`draft` → `sent` → `accepted`), solo backend y sin autenticación |
| 12 | Listado y botones de estado | `GET /api/quotes` (50 más recientes), página `/quotes` y botones en `/quotes/:id`; sin autenticación, cualquiera puede ver y cambiar cotizaciones |
| 13 | Integración continua | GitHub Actions: typecheck, pruebas y build en cada push a `main` y en pull requests |
| 14 | Vista previa de propuesta | `POST /api/proposals/preview` calcula varias soluciones sin guardar; solo backend |
| 15 | Propuestas guardadas | `POST` y `GET /api/proposals`; migración 006; solo backend |
| 16 | Estado de propuestas | `PATCH /api/proposals/:id/status`; solo backend |

## Qué sigue (propuesta, sujeta a revisión)

Todo es de DealCraft. Cada punto se revisa antes de empezar.

1. **Flujo comercial**: cambiar el estado de una cotización (`draft` → `sent` → `accepted`) y listar las cotizaciones guardadas. Las oportunidades comerciales se deciden después, no están aprobadas.
2. **Testing**: pruebas del frontend (hooks y panel de cotización).
3. **Asesor de IA como capa posterior** (dentro de DealCraft, sin framework de agentes ni microservicios): recomendaciones y base de conocimiento, con la regla de que la IA no inventa precios, módulos ni reglas y de que sus recomendaciones se validan contra el backend. Requiere una sesión de diseño previa; no se empieza hasta cerrar el producto base.
4. **Docker y CI** (contenedores y GitHub Actions).
5. **Entrega**: README en español y luego en inglés.

## Deuda conocida

- Flux no tiene módulos adicionales (Nova CRM y Atlas ERP sí).
- `backend/src/data/solutions.ts` (datos en memoria) lista para Nova CRM las features antiguas ("Embudo de ventas", "Recordatorios"), distintas a las del seed. Solo afecta al modo sin base de datos.
- Legacy POS es una licencia única; `billingUnit` solo modela cobros mensuales. Se dejó `per_organization` como marcador (está inactiva y no se publica). Si se reactiva hace falta un valor `one_time` (nueva migración y etiqueta en el frontend).
- Todo es MXN y sin impuestos, por diseño.
- El frontend tiene pruebas de estado, listado y guardado (Vitest + Testing Library); faltan las del configurador completo.
- No hay autenticación: cualquiera con el id de una cotización la puede leer.

## Pruebas

- Backend: `npm test` desde la raíz. Corre sin base de datos.
- Pruebas contra PostgreSQL real (opcionales): se activan con la variable `DEALCRAFT_TEST_DATABASE_URL` apuntando a una base **desechable**. Cada prueba usa un esquema temporal que borra al terminar.

```bash
DEALCRAFT_TEST_DATABASE_URL=postgresql://usuario:clave@localhost:5432/base_de_pruebas npm test
```

## Cómo correr el proyecto

```bash
npm run install:all   # solo la primera vez
npm run dev           # API en :3001 y frontend en :5173
```

Necesita `backend/.env` (copia `backend/.env.example` y pon tu contraseña; `.env` nunca se sube a Git).
