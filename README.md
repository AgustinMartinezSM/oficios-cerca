# OficiosCerca

Marketplace local mobile-first para encontrar profesionales de oficios (electricistas, plomeros,
gasistas, albañiles, pintores y más) por ciudad: buscá, pedí presupuesto gratis, compará
cotizaciones, coordiná por mensajes y dejá tu reseña.

> **Estado**: MVP en construcción por hitos (ver [PLAN.md](PLAN.md) y [PROGRESS.md](PROGRESS.md)).
> Este README se completa en el hito final.

## Stack

Next.js 15 (App Router) · TypeScript estricto · Tailwind CSS v4 · Prisma 6 + PostgreSQL ·
Auth.js v5 (Credentials + JWT) · Zod · Vitest · Playwright.

**Sin dependencias externas**: la base de datos es un PostgreSQL real embebido (vía npm, sin
Docker), los emails se loguean a consola y no hay API keys de ningún tipo.

## Correr desde cero (Windows, sin Docker)

Requisitos: Node.js 20+ (probado con 24) y npm.

```bash
# 1. Configuración
cp .env.example .env          # y opcionalmente regenerá AUTH_SECRET

# 2. Dependencias (todo local al proyecto)
npm install

# 3. Base de datos (queda corriendo; dejá esta terminal abierta)
npm run db:start

# 4. En OTRA terminal: schema + datos de ejemplo
npm run db:migrate
npm run db:seed

# 5. Levantar la app
npm run dev                   # → http://localhost:3010
```

¿Tenés Docker? Podés reemplazar el paso 3 por `docker compose up -d` (misma DATABASE_URL).

## Verificación

```bash
npm run lint
npm run typecheck
npm run test        # unit + integración (necesita db:start corriendo)
npm run build
npm run e2e         # smoke end-to-end (build de producción + Playwright)
```

## Credenciales seed (solo desarrollo local)

| Rol | Email | Contraseña |
|---|---|---|
| Admin | `admin@oficios.local` | `Admin123!` |
| Cliente | `cliente@oficios.local` | `Cliente123!` |
| Profesional | `profesional@oficios.local` | `Pro12345!` |

(El resto de los usuarios seed usa `Seed1234!`.)

## Puertos

| Qué | Puerto |
|---|---|
| App (dev) | 3010 |
| App (e2e) | 3100 |
| PostgreSQL embebido | 5433 (datos en `./.pgdata`) |

**¿Puerto 5433 ocupado?** El script no mata procesos ajenos: corré
`cross-env DB_PORT=55433 npm run db:start` y actualizá el puerto en `DATABASE_URL` (.env).

## Solución de problemas

- **`npm run db:start` falla al arrancar**: si cerraste la terminal sin Ctrl+C puede quedar un
  `postgres.exe` huérfano de este proyecto. Verificá con `Get-Process postgres`; si su ruta es
  el `.pgdata` de este proyecto, terminalo y borrá `.pgdata/postmaster.pid`. Si es de otro
  proyecto, no lo toques: usá otro puerto.
- **Antivirus**: si Defender bloquea `postgres.exe` (vive en `node_modules`), agregá una
  exclusión para la carpeta del proyecto.
- **Firewall en e2e**: la primera corrida de Playwright puede pedir permiso de firewall para
  Node — aceptalo una vez.
- **Resetear la base**: apagá `db:start` y corré `npm run db:reset`, después volvé a migrar y seedear.

## Seguridad — notas conocidas

- `npm audit`: quedan 2 avisos *moderate* por el postcss empaquetado **dentro** de Next
  (build-time, sin fix disponible en ninguna versión de Next a la fecha). Sin impacto en runtime.
- El rate limiting es en memoria (single-instance); documentado en SPEC/PLAN como límite del MVP.
