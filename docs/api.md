# API

Base: `http://localhost:3001`. Todas las respuestas son JSON. Éxito: `{ "data": ... }`. Error: `{ "error": { "code", "message", "details"? } }`.
Los importes son **centavos enteros** (MXN, sin impuestos).

## Catálogo

| Método y ruta | Descripción |
|---|---|
| `GET /api/health` | `{ "status": "ok" }` |
| `GET /api/solutions` | Soluciones activas |
| `GET /api/solutions/:id` | Una solución activa (404 si no existe o está inactiva) |
| `GET /api/solutions/:id/options` | Módulos activos de la solución |

Campo importante de cada solución: `billingUnit` (`per_user` o `per_organization`). `licenseType` es solo texto comercial.

## Configurador

`POST /api/solutions/:id/configurations/validate` con `{ "optionIds": ["nova-embudo"] }`
- `200` → `{ "data": { "valid": true } }`
- `422` → `INVALID_CONFIGURATION` con `details` (códigos `UNKNOWN_OPTION`, `DUPLICATE_OPTION`, `MISSING_REQUIREMENT`, `MUTUALLY_EXCLUSIVE`)
- `400` si el cuerpo está mal formado o trae campos no permitidos

## Cotización (sin guardar)

`POST /api/solutions/:id/quotes` con `{ "optionIds": [...], "users": 3 }`
- `users` es obligatorio solo si hay alguna partida por usuario; entero de 1 a 10000.
- `200` → partidas, subtotales por unidad de cobro y `monthlyTotalCents`.
- `422` si la configuración no es válida · `400` si falta `users` o hay campos no permitidos (por ejemplo un precio) · `404` si la solución no existe o está inactiva.

Ejemplo (Nova CRM, 3 usuarios, Embudo): `monthlyTotalCents = 3 × 45000 + 29900 = 164900`.

## Vista previa de propuesta (varias soluciones, sin guardar)

`POST /api/proposals/preview` con `{ "solutions": [{ "solutionId", "optionIds", "users"? }] }` (de 1 a 10, sin repetir).

- `200` → `{ currency, quotes: [{ solutionId, quote }], monthlyTotalCents }`.
- Si una solución falla se rechaza toda: `404`, `400` (falta `users`) o `422`, con `solutionId` en `details`.

## Propuestas guardadas

| Método y ruta | Descripción |
|---|---|
| `POST /api/proposals` | El cuerpo de la vista previa más `clientName` (ficticio, 1 a 120). Recalcula y guarda todo o nada. `201` |
| `GET /api/proposals` | Las 50 más recientes, sin detalle |
| `GET /api/proposals/:id` | La propuesta con sus cotizaciones |

Las cotizaciones de una propuesta no aparecen en `GET /api/quotes` y su estado no se cambia por separado (`409`).

## Cotizaciones guardadas

| Método y ruta | Descripción |
|---|---|
| `POST /api/quotes` | Cuerpo `{ "solutionId", "optionIds", "users"? }`. Recalcula en el servidor y guarda. `201` con `Location: /api/quotes/:id` |
| `GET /api/quotes/:id` | La cotización guardada. `404` si no existe o el id no es un UUID |

Respuesta de ejemplo:

```json
{
  "data": {
    "id": "0450eef5-9187-42f3-9d09-9765325a910c",
    "solutionId": "nova-crm",
    "users": 3,
    "status": "draft",
    "createdAt": "2026-12-21T22:30:00.000Z",
    "quote": {
      "currency": "MXN",
      "lines": [
        { "id": "nova-crm", "name": "Nova CRM", "kind": "base", "billingUnit": "per_user", "unitPriceCents": 45000, "quantity": 3, "totalCents": 135000 },
        { "id": "nova-embudo", "name": "Embudo de ventas", "kind": "option", "billingUnit": "per_organization", "unitPriceCents": 29900, "quantity": 1, "totalCents": 29900 }
      ],
      "subtotals": { "per_user": 135000, "per_organization": 29900 },
      "monthlyTotalCents": 164900
    }
  }
}
```

El cliente nunca envía precios ni totales: cualquier campo extra se rechaza con `400`.

## Estado de una propuesta

`PATCH /api/proposals/:id/status` con `{ "status": "sent" }`. Solo `draft` → `sent` → `accepted`; lo demás responde `409`. No cambia precios ni cotizaciones.
