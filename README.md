# Affiliate & Commission Engine (Shopify App MVP)

MVP de una app embebida en Shopify para:
- gestionar afiliados (CRUD),
- capturar atribución por `?ref=CODE`,
- registrar conversiones desde un **Web Pixel** (`checkout_completed`),
- cobrar comisión de servicio del **5%** mediante **Usage Charges** (Billing API),
- visualizar métricas de ventas y comisiones en el panel admin.

## 1. Stack obligatorio usado

- Framework: React Router (template oficial Shopify React Router)
- Lenguaje: TypeScript
- Frontend: React + Shopify App Bridge + Polaris Web Components
- Base de datos: SQLite + Prisma
- Infraestructura: local development (`shopify app dev`)
- Extension: Web Pixel extension (`extensions/affiliate-pixel`)

## 2. Estado del MVP (Checklist)

- Dashboard admin con métricas:
  - Total de ventas referidas
  - Total de comisiones de la app (5%)
  - Total de comisiones a afiliados
- CRUD de afiliados por tienda
  - Código único por tienda (`shop + code`)
  - Comisión configurable por afiliado
- Captura de tráfico:
  - El pixel escucha `page_viewed`
  - Lee `?ref=...`
  - Persistencia client-side en `browser.localStorage` y `browser.sessionStorage`
- Tracking de conversiones:
  - Pixel escucha `checkout_completed`
  - Envía payload de conversión al backend (`/api/pixel/conversion`)
- Billing por uso:
  - Se requiere plan Usage (capped amount) al entrar a la app
  - Al procesar conversión, se crea `appUsageRecordCreate` por 5%
- Seguridad y robustez:
  - Validación estricta de payload
  - Firma HMAC opcional (`PIXEL_SIGNING_SECRET`)
  - Idempotencia por constraints + idempotency key
  - Reintentos por throttling en GraphQL Admin API

## 3. Arquitectura funcional

## Estructura modular

```text
app/
  config/
  contracts/
  repositories/
  services/
  components/
  routes/
```

- `config`: reglas/constantes de negocio (billing, fees, defaults).
- `contracts`: tipos y validaciones de payload de entrada.
- `repositories`: acceso a datos (Prisma) aislado.
- `services`: reglas de negocio y orquestación.
- `components`: bloques UI reutilizables de admin.
- `routes`: capa HTTP (loader/action) lo más delgada posible.

### Flujo de atribución y cobro

1. Usuario entra al storefront con `?ref=TIENDASMART2026`.
2. Web Pixel (`page_viewed`) captura y persiste el código.
3. En `checkout_completed`, el pixel envía evento al backend con:
   - `sourceEventId`, `shop`, `refCode`, `orderId`, `orderTotal`, `currencyCode`.
4. Backend valida payload y (si configurado) firma HMAC.
5. Backend busca afiliado activo por `(shop, code)`.
6. Backend crea conversión idempotente.
7. Backend calcula:
   - comisión app = `orderTotal * 0.05`
   - comisión afiliado = `orderTotal * commissionRate`
8. Backend crea usage charge en Shopify usando la suscripción activa.
9. Dashboard muestra métricas agregadas y últimas conversiones.

## 4. Modelo de datos (Prisma)

Tablas principales:
- `ShopSettings`: configuración por tienda (capped amount, moneda, modo test).
- `Affiliate`: afiliados por tienda con `commissionRate` e `isActive`.
- `Conversion`: evento de conversión referida + montos + estado de billing.
- `UsageCharge`: traza del charge de uso (idempotency key, estado, error).
- `Session`: sesiones OAuth de Shopify (template base).

Claves de integridad relevantes:
- `Affiliate @@unique([shop, code])`
- `Conversion @@unique([shop, sourceEventId])`
- `Conversion @@unique([shop, orderId])`
- `UsageCharge idempotencyKey @unique`

Esto evita doble contabilización y doble cobro ante reintentos.

## 5. Endpoints y rutas relevantes

- Admin:
  - `/app` Dashboard de métricas
  - `/app/affiliates` CRUD de afiliados
- API:
  - `/api/pixel/conversion` ingestión de conversiones del pixel
  - `/api/health` health check JSON
- Webhooks:
  - `/webhooks/app/uninstalled`
  - `/webhooks/app/scopes_update`

## 6. Setup local

## Requisitos
- Node 20+
- Shopify CLI
- App creada en Partner Dashboard
- Dev store para pruebas

## Instalación

```bash
npm install
npx prisma migrate dev
```

## Variables recomendadas

Variables Shopify (inyectadas por CLI normalmente):
- `SHOPIFY_API_KEY`
- `SHOPIFY_API_SECRET`
- `SHOPIFY_APP_URL`
- `SCOPES`

Variables de negocio:
- `DEFAULT_CAPPED_AMOUNT=100`
- `BILLING_CURRENCY=USD`
- `BILLING_TEST_MODE=true`
- `PIXEL_SIGNING_SECRET=super_secret_for_hmac`

## Ejecutar

```bash
npm run dev
```

## Validaciones de calidad

```bash
npm run typecheck
npm run lint
npm run build
```

## 7. Configuración del Web Pixel

Extension: `extensions/affiliate-pixel`

Campos de settings:
- `appUrl`: URL pública de la app (túnel o dominio)
- `shopDomain`: `tu-tienda.myshopify.com`
- `signingSecret`: debe coincidir con `PIXEL_SIGNING_SECRET`

Una vez instalada la app, activar/configurar el pixel desde Shopify Admin (Customer Events / Pixel configuration).

## 8. Demo recomendada (video 3-5 min)

1. Instalar app (mostrar aceptación de plan usage capped).
2. Crear afiliado en `/app/affiliates` (ej. `TIENDASMART2026`, 12%).
3. Abrir storefront con `?ref=TIENDASMART2026`.
4. Simular compra hasta `checkout_completed`.
5. Mostrar en dashboard:
   - incremento en ventas referidas,
   - comisión app (5%),
   - comisión afiliado.
6. Mostrar en DB (`Conversion`, `UsageCharge`) que se generó el cargo.

## 9. Decisiones de arquitectura y alternativas

## Estructura elegida
- App monolítica (admin + API ingestion + billing worker inline) para MVP.
- Pixel como fuente de evento transaccional.
- Billing ejecutado en el backend inmediatamente luego de persistir conversión.

## Alternativas consideradas
- ScriptTag legacy: descartado por requerimiento explícito.
- Cola asíncrona desde día 1: descartada para MVP local por simplicidad operativa.
- Verificación adicional del order por API en cada evento: viable, pero añade latencia y costo API en MVP.

## Asincronía e idempotencia
- Idempotencia de negocio por `sourceEventId` y `orderId`.
- Idempotencia de facturación por `idempotencyKey` único.
- Throttling: retry con backoff exponencial en llamadas GraphQL al Admin API.

## 10. Seguridad y validaciones

- Sanitización de dominio de tienda, moneda, código de afiliado y montos.
- Validación de esquema del payload antes de persistir.
- Soporte de firma HMAC (`X-Affiliate-Signature`) cuando `PIXEL_SIGNING_SECRET` está configurado.
- Sin firma válida (cuando obligatoria): `401`.

## 11. Escalabilidad (escenario >1000 tiendas)

Para migrar a alta concurrencia:

1. Cambiar SQLite por PostgreSQL.
2. Introducir cola (SQS/RabbitMQ/Kafka) para desacoplar ingestión y billing.
3. Worker pool para usage charges con reintentos y DLQ.
4. Índices adicionales:
   - `Conversion(shop, createdAt DESC)`
   - `Conversion(shop, billingStatus, createdAt DESC)`
   - `UsageCharge(shop, status, createdAt DESC)`
5. Particionado por rango de fecha en tabla de eventos/conversiones (Postgres nativo).
6. Caching de metadatos de suscripción activa por tienda.
7. Observabilidad (logs estructurados, métricas, tracing distribuido).

## Consistencia de datos
- Primero se persiste conversión.
- Luego billing.
- Se registra estado `CHARGED/FAILED/SKIPPED` y error.
- Esto permite recuperación/reproceso sin perder trazabilidad.

## 12. DevOps (sustentación teórica solicitada)

## Gestión de entornos
- `dev`: túnel local + app de desarrollo en Partner Dashboard.
- `staging`: app separada (client id independiente), datos aislados y base staging.
- `prod`: app productiva con dominios y secretos productivos.

Recomendación: una app por entorno en Partner Dashboard para evitar mezclar scopes/webhooks/config.

## Pipeline CI/CD (GitHub Actions)

Pasos mínimos antes de deploy:
1. `npm ci`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`
5. `npx prisma migrate deploy` (solo en deploy target)
6. Smoke checks (`/api/health`)
7. Deploy automatizado

Extras senior:
- escaneo de secretos (gitleaks),
- auditoría de dependencias,
- policy checks de branch protection.

## Estrategia de despliegue
- Container (Docker) para backend app.
- Variables y secretos por entorno desde Secret Manager.
- Rotación de secretos:
  - dual-key rollout (clave activa + clave siguiente),
  - ventana de coexistencia para HMAC.
- Health checks:
  - liveness: proceso HTTP arriba
  - readiness: DB conectada + endpoint `/api/health`.

Plataformas viables:
- VPS + Docker Compose
- Render/Fly.io
- AWS (ECS/Fargate) con Postgres gestionado

## 13. Git Flow

Se trabajó con Feature Branch workflow:
- rama principal estable (`main`)
- rama de feature para MVP
- PR con revisión, checks y merge

(Alternativamente, trunk-based con feature flags para equipos de alta frecuencia).

## 14. Limitaciones actuales del MVP

- La configuración del pixel (settings) se carga manualmente.
- El worker de billing está inline (sin cola dedicada).
- La validación antifraude puede reforzarse con verificación cruzada del order contra Admin API en todos los eventos.

Estas limitaciones son intencionales para mantener alcance de MVP local, sin bloquear una evolución directa a arquitectura productiva.
