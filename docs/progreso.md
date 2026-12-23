# Progreso de DealCraft

Última actualización: 21/dic/2026.

DealCraft es un configurador y cotizador de soluciones empresariales (proyecto educativo, datos ficticios).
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

## Qué sigue (en el orden del plan)

1. **Flujo comercial**: cambiar el estado de una cotización (`draft` → `sent` → `accepted`), listarlas y mostrarlas en el frontend (guardar y ver una cotización).
2. **Testing**: pruebas del frontend (hook y panel de cotización).
3. **AgentLab**: el cliente describe su problema y DealCraft recomienda, configura y cotiza (Knowledge Hub, agent harness, evaluación). Primero una sesión de diseño de arquitectura.
4. **MCP** y **harness de evaluación en Python**.
5. **Docker y CI** (contenedores y GitHub Actions).
6. **Entrega**: README en español y luego en inglés.

## Deuda conocida

- Atlas ERP y Flux no tienen módulos adicionales; solo Nova CRM.
- `backend/src/data/solutions.ts` (datos en memoria) lista para Nova CRM las features antiguas ("Embudo de ventas", "Recordatorios"), distintas a las del seed. Solo afecta al modo sin base de datos.
- Legacy POS es una licencia única; `billingUnit` solo modela cobros mensuales. Se dejó `per_organization` como marcador (está inactiva y no se publica). Si se reactiva hace falta un valor `one_time` (nueva migración y etiqueta en el frontend).
- Todo es MXN y sin impuestos, por diseño.
- El frontend no tiene pruebas automáticas; solo typecheck y build.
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
