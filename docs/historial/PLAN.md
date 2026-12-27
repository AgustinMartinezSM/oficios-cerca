# OficiosCerca — Plan técnico (MVP)

> Versión 1.0 — 2026-07-09. Estado: **aprobado e implementado** — hitos 1 a 8 completos,
> 9 a 11 pendientes (ver §10 y `PROGRESS.md`). Complementa SPEC.md.

---

## 1. Stack y versiones (pinneadas EXACTAS, sin `^`)

Verificado contra el ecosistema real a julio 2026; los pins evitan breaking changes conocidos.

| Paquete | Versión | Por qué esta versión |
|---|---|---|
| next | **15.5.20** | `create-next-app@latest` hoy scaffoldea Next 16 (con `proxy.ts`); 15.5 es la línea mantenida que calza con la documentación de Auth.js v5 e incluye el fix de CVE-2025-29927. Migrar a 16 después = solo `middleware.ts`→`proxy.ts`. |
| next-auth | **5.0.0-beta.31** | v5 nunca salió de beta pero es el camino oficial para App Router (peerDeps: next ^14\|\|^15\|\|^16). Pin exacto porque el comportamiento cambió entre betas. |
| prisma / @prisma/client | **6.19.3 / 6.19.3** | Prisma 7 (latest) rompe el plan: `url` fuera del datasource, `prisma.config.ts` y driver adapter obligatorios, generator nuevo. Prisma 6 es la rama estable madura; el schema ya fue validado con `prisma validate` en 6. Bonus: no importa `pg`. **Bump 6.19.2→6.19.3 en el Hito 1** por una vulnerabilidad de su dependencia `effect` (npm audit; ver TEST_RESULTS.md, Hito 1). |
| tailwindcss | 4.x (scaffold) | v4 es CSS-first: **no existe `tailwind.config`**; todos los tokens van en `globals.css` con `@theme`. |
| zod | 4.x (pin exacto al instalar) | Validación de todo input. |
| bcryptjs | **3.0.3** | JS puro (sin binarios nativos en Windows), rewrite 2025 dual ESM/CJS. |
| embedded-postgres | **18.4.0-beta.17** | PostgreSQL 18.4 real vía npm, sin Docker. **Probado empíricamente en esta máquina** (Win11 Home, Node 24, sin admin): install 7s, initdb 8.5s, arranca OK. Solo publica versiones beta → pin exacto obligatorio (el major del paquete = major de PG; un salto rompería el datadir). |
| vitest | **4.1.10** | Se planificó 4.0.18 (4.1.x tiene una regresión CJS abierta con `pg`, dependencia de embedded-postgres). **Bump 4.0.18→4.1.10 en el Hito 1** por la CVE crítica del UI server (npm audit; ver TEST_RESULTS.md, Hito 1). La regresión de 4.1 no nos afecta: solo golpea a quien importa `pg` directamente y nuestros tests no lo hacen (Prisma 6 usa su propio engine). |
| @playwright/test | estable actual (pin al instalar) | Solo Chromium, `workers: 1`. |
| lucide-react, clsx, tsx, cross-env, vite-tsconfig-paths | estables (pin al instalar) | Iconos, classnames, runner de seed, env vars en Windows, alias `@/` en Vitest. |

**Reglas**: siempre `npx prisma` (bin local), jamás `npx prisma@latest`. Script `lint` = `eslint .`
con flat config (lo que scaffoldea la CLI de Next 15.5) — `next lint` está deprecado.

## 2. Decisiones técnicas clave

1. **DB de desarrollo sin Docker**: `scripts/db-start.mjs` con embedded-postgres, **puerto 5433**
   (evita choques con un Postgres local en 5432), datadir `./.pgdata` (gitignoreado), proceso
   long-running estilo `docker compose up`. **Crítico (verificado en esta máquina)**: initdb
   hereda el locale Windows y crea el cluster en WIN1252 → pasar
   `initdbFlags: ['--encoding=UTF8', '--locale=C']` (el roundtrip "ñandú año 😀" pasa con el fix).
   El script crea las 3 databases si no existen: `oficios_dev`, `oficios_test`, `oficios_e2e`;
   detecta instancia previa en 5433 y la reusa; ante `postmaster.pid` stale informa el comando de
   limpieza. `docker-compose.yml` equivalente: `postgres:18-alpine`, puerto 5433,
   `POSTGRES_INITDB_ARGS: "--encoding=UTF8 --locale=C"` (paridad exacta). **Todo el código depende
   solo de `DATABASE_URL`** — fallback documentado: instalador oficial de PostgreSQL.
2. **URLs de DB derivadas, nunca hardcodeadas**: tests e2e/integración derivan su URL de
   `DATABASE_URL` reemplazando solo el nombre de la database, y asserten que contiene `_test` /
   `_e2e` antes de cualquier reset/truncate.
3. **Toda mutación es Server Action** con patrón uniforme: Zod `.strict()` parse → guard de
   sesión/rol → ownership en el `where` de Prisma → transacción si es multi-tabla →
   `revalidatePath` → `ActionResult<T>` tipado. Único route handler: `/api/auth/[...nextauth]`.
4. **Auth.js v5 split**: `src/server/auth/config.ts` (edge-safe: pages, session jwt, callbacks
   jwt/session con rol) + `src/server/auth/index.ts` (Credentials + Prisma + bcryptjs; exporta
   `auth`, `signIn`, `signOut`, `handlers`). Middleware con matcher sobre `/cliente|/pro|/admin`
   = solo UX; la autorización real vive en layouts + actions (defensa en profundidad).
   **Gotcha conocido**: `signIn('credentials')` en un server action lanza excepciones — capturar
   SOLO `AuthError` (mapear a mensaje genérico) y **re-lanzar todo lo demás** (incl.
   `NEXT_REDIRECT`). Plan B si el split edge da fricción: Next 15.5 soporta `runtime: 'nodejs'`
   estable en middleware.
5. **Paths canónicos** (única fuente de verdad sobre dónde vive cada cosa):
   - Prisma singleton: `src/server/db.ts` (patrón globalThis, `import 'server-only'`).
   - Guards: `src/server/auth/guards.ts` → `requireSession()`, `requireRole(role)`,
     `requireProProfile()`. Los tests de integración mockean **solo** `@/server/auth`.
   - Schemas Zod: `src/validators/*` (compartidos client/server, todos `.strict()`).
   - Lógica pura: `src/lib/*` — **prohibido** importar Prisma/`next/*` ahí (regla que hace
     posible el unit testing): rating, máquinas de estado, relevancia/orden, haversine, formatos.
   - DTOs: mappers **puros** en `src/lib/dto.ts` (unit-testeables; convierten `Decimal→number`
     SIEMPRE — pasar un Decimal de Prisma a un client component rompe en runtime); la capa
     `src/server/data/*` es la única que consulta Prisma, con `select` explícito por nivel de
     visibilidad.
   - Sin capa `services`: la orquestación vive en las actions (transacciones con
     `prisma.$transaction`); helpers compartidos en `server/data`.
6. **Tokens de diseño exclusivamente en `globals.css` con `@theme`** (`--color-brand-600`,
   `--color-trust-600`, `--color-ink-*`, `--shadow-card`, `--font-sans`). No existe
   `tailwind.config` en este repo (en v4 uno creado a mano se ignora silenciosamente).
7. **Providers abstraídos** en `src/providers/`: `MapProvider` (interfaz + `StaticMapProvider`
   sobre dataset tipado `src/lib/data/cities.ts`, la misma fuente que usa el seed; `distanceKm`
   haversine) y `EmailProvider` (interfaz + `ConsoleEmailProvider` con prefijo `[EMAIL]`;
   eventos: nueva solicitud, nueva cotización, cotización aceptada, verificación resuelta).
   Factories por env (`MAP_PROVIDER=static`, `EMAIL_PROVIDER=console`).
8. **Imágenes**: placeholders SVG locales en `/public/images/` (avatares por iniciales
   determinísticas, portfolio genérico por rubro, íconos de categoría). Campos `*Url` listos
   para storage futuro sin migración.
9. **Rate limiting en memoria** (`src/server/rate-limit.ts`): login 5/15min por IP+email,
   registro 5/h por IP, mensajes/solicitudes 30/h por usuario. Limitación single-instance
   documentada.
10. **AdminActionLog**: helper único `logAdminAction()` llamado desde las actions admin,
    append-only, sin UI ni tests dedicados. Primer candidato a recorte si el cronograma aprieta.

## 3. Estructura de carpetas

```
oficios-cerca/
├── prisma/               # schema.prisma, migrations/ (con CHECK rating 1..5 a mano), seed.ts
├── public/images/        # avatars/, portfolio/, categories/ (SVG locales)
├── scripts/              # db-start.mjs, db-reset.mjs
├── docker-compose.yml
├── src/
│   ├── app/
│   │   ├── layout.tsx, globals.css (@theme), error.tsx, not-found.tsx
│   │   ├── (public)/     # / , /buscar , /profesionales/[slug]  (layout con Navbar/Footer)
│   │   ├── (auth)/       # /auth/login , /auth/registro , /auth/error (layout minimal)
│   │   ├── cliente/      # layout guard CLIENTE + páginas §4
│   │   ├── pro/          # layout guard PROFESIONAL + páginas §4
│   │   ├── admin/        # layout guard ADMIN + páginas §4
│   │   └── api/auth/[...nextauth]/route.ts
│   ├── components/
│   │   ├── ui/           # Button, Input, Select, Textarea, Card, Badge, Tabs, Dialog, Sheet,
│   │   │                 # Toast, Avatar, Skeleton, EmptyState, Rating, FormField, SubmitButton
│   │   ├── feature/      # professionals/, search/, requests/, quotes/, messages/, reviews/, admin/
│   │   └── layout/       # Navbar, Footer, DashboardShell, BottomNav, Sidebar, UserMenu
│   ├── server/           # todo con import 'server-only'
│   │   ├── auth/         # config.ts (edge-safe), index.ts, guards.ts
│   │   ├── actions/      # auth.ts, professional-profile.ts, job-requests.ts, quotes.ts,
│   │   │                 # messages.ts, reviews.ts, favorites.ts, reports.ts, admin.ts
│   │   ├── data/         # queries Prisma con select explícito por entidad
│   │   ├── db.ts         # singleton PrismaClient
│   │   └── rate-limit.ts
│   ├── providers/        # map/ (types, static-map-provider, factory), email/ (types, console, factory)
│   ├── validators/       # Zod por dominio (auth, job-request, quote, review, message, profile, admin, search)
│   ├── lib/              # PURO (sin Prisma/Next): dto.ts, rating.ts, job-request-status.ts,
│   │                     # quote-status.ts, search.ts, haversine.ts, format.ts, slugs.ts,
│   │                     # constants.ts (mapa enum→{label,color,icono} + microcopy), images.ts,
│   │                     # data/cities.ts
│   ├── types/            # next-auth.d.ts (augmentation), dto.ts, search.ts
│   ├── hooks/            # useFormAction (useActionState + toast)
│   └── middleware.ts
├── tests/
│   ├── unit/             # validators, lib, dto
│   ├── integration/      # actions + Prisma real (global-setup.ts, setup-db.ts)
│   └── mocks/            # empty.ts (alias server-only)
├── e2e/                  # 01-flujo-core, 02-pro-y-admin, 03-seguridad (+ global-setup.ts)
├── SPEC.md PLAN.md BRAND.md PROGRESS.md TEST_RESULTS.md README.md CONTRIBUTING.md .env.example
└── vitest.config.ts, playwright.config.ts, package.json
```

**Regla de dependencias**: `app → components → (lib, validators)`; `app → server/* → lib`.
Los componentes jamás importan `@/server` (regla ESLint `no-restricted-imports`).

## 4. Mapa de rutas (canónico)

| Grupo | Rutas |
|---|---|
| Público | `/` · `/buscar` · `/profesionales/[slug]` |
| Auth | `/auth/login` · `/auth/registro` (`?rol=`) · `/auth/error` |
| Cliente | `/cliente` · `/cliente/solicitudes` · `/cliente/solicitudes/nueva?pro=` · `/cliente/solicitudes/[id]` (`?tab=detalle|cotizacion|mensajes`) · `/cliente/favoritos` · `/cliente/resenas` · `/cliente/perfil` |
| Pro | `/pro` · `/pro/onboarding` · `/pro/solicitudes` · `/pro/solicitudes/[id]` (cotizar = sheet acá) · `/pro/perfil` |
| Admin | `/admin` · `/admin/categorias` · `/admin/usuarios` · `/admin/verificaciones` · `/admin/resenas` · `/admin/reportes` |
| API | `/api/auth/[...nextauth]` (único handler) |

La reseña se crea vía dialog reutilizable (desde el detalle y desde `/cliente/resenas`); no hay
página dedicada. No hay `/categorias/*` ni `/pro/cotizaciones` (tabs y links cubren ambos).

## 5. Modelo de datos — `schema.prisma` definitivo

Validado con `prisma validate` (Prisma 6). Ajustes derivados de las decisiones de SPEC §2:
`QuoteStatus` sin `VENCIDA` (derivado de `expiresAt`), `Quote.rejectReason` agregado.

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Role { CLIENTE PROFESIONAL ADMIN }
enum VerificationStatus { PENDIENTE VERIFICADO RECHAZADO }
enum JobRequestStatus { ABIERTA COTIZADA ACEPTADA EN_PROGRESO FINALIZADA CANCELADA }
enum Urgency { NORMAL URGENTE_24H }
enum TimeWindow { MANANA TARDE NOCHE FLEXIBLE }
enum QuoteStatus { ENVIADA ACEPTADA RECHAZADA }   // "vencida" = ENVIADA && expiresAt < now (derivado)
enum ReviewStatus { VISIBLE OCULTA }
enum ReportTargetType { PROFESIONAL RESENA }
enum ReportReason { SPAM CONTENIDO_INAPROPIADO FRAUDE DATOS_FALSOS OTRO }
enum ReportStatus { ABIERTO RESUELTO DESCARTADO }

model User {
  id           String  @id @default(cuid())
  email        String  @unique
  passwordHash String
  name         String
  role         Role    @default(CLIENTE)
  phone        String?          // PRIVADO: jamás en vistas públicas
  avatarUrl    String?
  isActive     Boolean @default(true)   // suspensión por admin; bloquea login y listados
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  accounts Account[]  sessions Session[]  professionalProfile ProfessionalProfile?
  jobRequests JobRequest[] @relation("ClientJobRequests")
  messages Message[]  reviews Review[] @relation("ReviewAuthor")  favorites Favorite[]
  reportsMade Report[] @relation("ReportReporter")  reportsResolved Report[] @relation("ReportResolver")
  verificationsReviewed VerificationRequest[] @relation("VerificationReviewer")
  adminActions AdminActionLog[]
}

// Account/Session: los espera el PrismaAdapter de Auth.js; vacíos con Credentials+JWT,
// pero evitan migración si se suma OAuth. (Sin VerificationToken: no hay magic links en MVP.)
model Account { /* campos estándar Auth.js + timestamps; @@unique([provider, providerAccountId]) */ }
model Session { /* campos estándar Auth.js + timestamps */ }

model Category {
  id String @id @default(cuid())
  name String @unique   slug String @unique   description String?
  icon String?          // nombre lucide
  isActive Boolean @default(true)   isFeatured Boolean @default(false)   sortOrder Int @default(0)
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  professionals ProfessionalCategory[]  jobRequests JobRequest[]
}

model City {
  id String @id @default(cuid())
  name String  province String  slug String @unique
  lat Float  lng Float          // seed; haversine en app
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  serviceAreas ServiceArea[]  jobRequests JobRequest[]  professionals ProfessionalProfile[]
  @@unique([name, province])
}

model ProfessionalProfile {
  id String @id @default(cuid())
  userId String @unique
  businessName String   slug String @unique
  bio String?           yearsExperience Int @default(0)
  phone String?         phoneVisible Boolean @default(false)
  acceptsUrgent Boolean @default(false)
  availability Json?    // { days: string[], windows: TimeWindow[] } — forma validada por Zod
  baseCityId String?
  verificationStatus VerificationStatus @default(PENDIENTE)  // denormalizado de VerificationRequest
  ratingAvg Decimal @default(0) @db.Decimal(3, 2)            // denormalizado; recalc transaccional
  ratingCount Int @default(0)                                 // 0 ⇒ UI muestra "Nuevo"
  isFeatured Boolean @default(false)
  onboardingCompleted Boolean @default(false)                 // false ⇒ no lista públicamente
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  baseCity City? @relation(fields: [baseCityId], references: [id], onDelete: SetNull)
  categories ProfessionalCategory[]  serviceAreas ServiceArea[]  portfolioItems PortfolioItem[]
  jobRequests JobRequest[]  quotes Quote[]  reviews Review[]  favoritedBy Favorite[]
  verificationRequests VerificationRequest[]  reports Report[]
  @@index([verificationStatus, ratingAvg])
}

model ProfessionalCategory { professionalId String  categoryId String  createdAt DateTime @default(now())
  /* FKs Cascade */ @@id([professionalId, categoryId]) @@index([categoryId]) }
model ServiceArea { professionalId String  cityId String  createdAt DateTime @default(now())
  /* FKs Cascade */ @@id([professionalId, cityId]) @@index([cityId]) }
model PortfolioItem { id String @id @default(cuid())  professionalId String  title String
  description String?  imageUrl String  sortOrder Int @default(0)  createdAt/updatedAt
  /* FK Cascade */ @@index([professionalId]) }

model JobRequest {
  id String @id @default(cuid())
  clientId String          // dueño
  professionalId String    // destinatario único (MVP dirigido)
  categoryId String  cityId String
  title String  description String
  approxAddress String?    // PRIVADO: dueño, destinatario y admin. Solo existe acá.
  urgency Urgency @default(NORMAL)  timeWindow TimeWindow @default(FLEXIBLE)
  estimatedBudget Decimal? @db.Decimal(12, 2)
  status JobRequestStatus @default(ABIERTA)
  cancelReason String?
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  client User @relation("ClientJobRequests", fields: [clientId], references: [id], onDelete: Cascade)
  professional ProfessionalProfile @relation(fields: [professionalId], references: [id], onDelete: Cascade)
  category Category @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  city City @relation(fields: [cityId], references: [id], onDelete: Restrict)
  images JobRequestImage[]  quotes Quote[]  conversation Conversation?  review Review?
  @@index([professionalId, status, createdAt]) @@index([clientId, status, createdAt]) @@index([categoryId, cityId])
}

model JobRequestImage { id/jobRequestId/url/altText?/sortOrder + timestamps  /* FK Cascade */ }

model Quote {
  id String @id @default(cuid())
  jobRequestId String  professionalId String
  price Decimal @db.Decimal(12, 2)
  description String  availability String  estimatedTime String?   // opcional (alineado con UX)
  status QuoteStatus @default(ENVIADA)
  rejectReason String?     // motivo opcional del cliente al rechazar / "Solicitud cancelada"
  expiresAt DateTime?
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  /* FKs Cascade */
  @@unique([jobRequestId, professionalId])   // una fila por pro y solicitud (re-envío = update)
  @@index([professionalId, status])
}

model Conversation { id String @id @default(cuid())  jobRequestId String @unique  // 1:1
  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt  // tocado al último mensaje
  /* FK Cascade */  messages Message[] }

model Message { id String @id @default(cuid())  conversationId String  senderId String
  body String  readAt DateTime?   // null = no leído; se marca al abrir el hilo
  createdAt/updatedAt  /* FKs Cascade */ @@index([conversationId, createdAt]) @@index([senderId]) }

model Review {
  id String @id @default(cuid())
  jobRequestId String @unique       // UNA reseña por trabajo (regla en DB)
  authorId String  professionalId String   // denormalizado para listar sin doble join
  rating Int @db.SmallInt           // 1..5 — Zod + CHECK manual en la migración SQL
  comment String
  status ReviewStatus @default(VISIBLE)
  createdAt/updatedAt  /* FKs Cascade */  reports Report[]
  @@index([professionalId, status, createdAt])
}

model Favorite { clientId String  professionalId String  createdAt DateTime @default(now())
  /* FKs Cascade */ @@id([clientId, professionalId]) @@index([professionalId]) }

model VerificationRequest { id String @id @default(cuid())  professionalId String
  status VerificationStatus @default(PENDIENTE)
  message String?  documentUrl String?  reviewNotes String?  reviewedById String?  reviewedAt DateTime?
  createdAt/updatedAt  /* professional Cascade, reviewedBy SetNull */
  @@index([status, createdAt]) @@index([professionalId]) }

model Report { id String @id @default(cuid())  reporterId String
  targetType ReportTargetType  professionalId String?  reviewId String?   // FKs nullable, no polimorfismo string
  reason ReportReason  detail String?  status ReportStatus @default(ABIERTO)
  resolvedById String?  resolvedAt DateTime?  resolutionNote String?
  createdAt/updatedAt  /* reporter/targets Cascade, resolvedBy SetNull */ @@index([status, createdAt]) }

model AdminActionLog { id String @id @default(cuid())  adminId String?
  action String  entityType String  entityId String  detail Json?
  createdAt DateTime @default(now())   // append-only, sin updatedAt (deliberado)
  /* admin SetNull */ @@index([entityType, entityId]) @@index([adminId, createdAt]) }
```

*(El archivo real escribe todos los campos completos; arriba se abrevian FKs/timestamps repetidos.)*

**Justificaciones clave**: cuid() no enumerables; `Decimal` para dinero/rating (nunca Float;
convertido a `number` en DTOs); denormalizaciones (`ratingAvg/Count`, `verificationStatus`,
`Review.professionalId`) recalculadas por agregado en la misma transacción (sin drift);
`onDelete`: poseído→Cascade, catálogo→Restrict (se desactiva, no se borra), auditoría→SetNull;
enums en español idénticos a la UI (`lib/constants.ts` es el único mapa enum→label/color/icono).

## 6. Patrones de seguridad obligatorios

- **P1 Guards**: `requireSession()` / `requireRole(role)` / `requireProProfile()` en la primera
  línea de toda action. Acciones sensibles recargan el User de DB (verifican `isActive` y rol
  real — mitiga JWT stale; sin revocación de JWT en MVP, documentado).
- **P2 Ownership en el `where`** (anti-IDOR): nunca `findUnique({id})` + if; 404 genérico.
- **P3 Zod `.strict()`**: campos que el usuario no controla (role, status, ids de dueño,
  ratings, flags de verificación) jamás aparecen en schemas de input; `data` de Prisma se
  construye campo por campo.
- **P4 DTOs con `select` explícito**: nada sensible sale de `server/data`; mappers puros en
  `lib/dto.ts`; `passwordHash` excluido de todo select.
- Anti-enumeración en login (mensaje único + compare contra hash dummy), callbackUrl solo
  paths relativos (`^\/(?!\/)`), sin mutaciones por GET, `react/no-danger` en error,
  seed aborta con `NODE_ENV=production`, `.env` gitignoreado desde el commit 1.
- Checklist completo de revisión (30+ ítems verificables por grep/test) — se ejecuta en Hito 11.

## 7. Testing

- **Unit (Vitest, project `unit`)**: solo `src/lib` + `src/validators` (puros). Validadores
  (incl. rechazo de campos extra y de `role: ADMIN`), rating (contrato: count 0 ⇒ "Nuevo";
  display 1 decimal), máquinas de estados (matrices `it.each`), relevancia/filtros, haversine
  (BsAs–Córdoba ≈ 646 km), DTOs (phoneVisible=false ⇒ sin phone; jamás approxAddress/email;
  sin instancias Decimal). < 5 s, paralelo.
- **Integración (project `integration`)**: actions reales + Prisma contra `oficios_test` en el
  mismo cluster (5433), `fileParallelism: false`, truncate + fixtures por archivo, mock solo de
  `@/server/auth` y `next/cache`. Casos: authz 1:1 con la matriz de SPEC §6, aceptar cotización
  (atómica e idempotente), rechazo → solicitud vuelve a ABIERTA → re-cotizar, cancelar rechaza
  la quote, reseñas (estado, doble reseña, recálculo), mensajería (terceros excluidos), registro
  (hash, email único case-insensitive, suspensión bloquea login).
- **E2E (Playwright, Chromium, workers 1, contra build de prod en puerto 3100, DB `oficios_e2e`
  reset+seed en globalSetup)**: `01-flujo-core` (AC 1,3–9 serial), `02-pro-y-admin` (AC 2,4,10:
  registro pro + onboarding + aparece en /buscar + admin verifica + badge + CRUD categoría),
  `03-seguridad` (AC 11,12: redirects por rol sobre `/cliente|/pro|/admin`, HTML público sin
  teléfono oculto/emails/direcciones).
- Config quirks Windows ya resueltos: alias con `fileURLToPath` (no `.pathname`), `cross-env`
  en scripts, build ANTES del webServer, `vite-tsconfig-paths`, bcrypt cost 4 en NODE_ENV=test.
- **No se testea**: render de componentes/RSC, estilos, cross-browser, coverage como gate.

**Hito verificado** = `lint → typecheck → test → build` en verde (+ `test:e2e` en hitos que
cierran flujo y en el final) + prueba manual mobile (390px) del happy path + bloque append-only
en TEST_RESULTS.md con conteos. Si algo falla, el hito no se declara.

## 8. Scripts npm y entorno

```jsonc
{
  "dev": "next dev -p 3010",                        // app dev en 3010 (regla de aislamiento)
  "build": "next build",
  "start": "next start",
  "lint": "eslint .",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:unit": "vitest run --project unit",
  "test:integration": "vitest run --project integration",
  "test:e2e": "npm run build && playwright test",   // playwright.config deriva la URL e2e; app e2e en 3100
  "e2e": "npm run test:e2e",                        // alias pedido en el brief
  "db:start": "node scripts/db-start.mjs",
  "db:migrate": "prisma migrate dev",
  "db:seed": "prisma db seed",                      // tsx prisma/seed.ts
  "db:studio": "prisma studio",
  "db:reset": "node scripts/db-reset.mjs"
}
```

`.env.example`:
```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/oficios_dev"
AUTH_SECRET="cambiame-generar-con-npx-auth-secret"
AUTH_TRUST_HOST=true
EMAIL_PROVIDER=console
MAP_PROVIDER=static
NEXT_PUBLIC_APP_URL=http://localhost:3010
```

**Puertos (regla de aislamiento)**: app dev **3010**, app e2e **3100**, DB embebida **5433**
(datadir `./.pgdata` dentro del proyecto). Si 5433 está ocupado por otro proceso, NO se matan
procesos ajenos: se cambia a **55433** vía `DB_PORT`/`DATABASE_URL` y se documenta en README.

`.gitignore` (mínimo obligatorio): `.env`, `node_modules/`, `.next/`, `.pgdata/`, `.data/`,
`*.log`, `logs/`, `coverage/`, `playwright-report/`, `test-results/`,
la configuración local de editores y herramientas.

Flujo desde cero: `cp .env.example .env` → `npm install` → `npm run db:start` (terminal 1, o
`docker compose up -d`) → `npm run db:migrate && npm run db:seed` → `npm run dev`.

## 9. Plan de seed (resumen — detalle en seed.ts)

Idempotente (upsert por email/slug), aborta en producción. Orden: ciudades → categorías →
usuarios → perfiles → categorías/zonas/portfolio → verificaciones → solicitudes → cotizaciones →
conversaciones/mensajes → reseñas → favoritos → reportes → log admin → **recálculo final de
ratings**.

- **14 categorías** (6 destacadas: electricidad, plomería, gas, albañilería, pintura, aire
  acondicionado) con icono lucide; **10 ciudades AR** con lat/lng reales (CABA, La Plata, Mar del
  Plata, Rosario, Santa Fe, Córdoba, Mendoza, Tucumán, Salta, Neuquén).
- **Usuarios**: admin@oficios.local/Admin123! · cliente@oficios.local/Cliente123! (+5 clientes) ·
  profesional@oficios.local/Pro12345! ("Electricidad Pérez", CABA, verificado, teléfono visible,
  urgencias, portfolio, destacado) + 23 pros realistas. Resto: `Seed1234!` (documentado).
- **Verificación**: 18 VERIFICADO / 4 PENDIENTE (cola admin) / 2 RECHAZADO con motivo. ~60%
  phoneVisible (≥1 con teléfono oculto para el e2e de privacidad), ~10 con urgencias, 6 destacados.
  Invariante: cada categoría destacada tiene ≥1 pro verificado en CABA.
- **8 solicitudes del par seed** cubriendo todos los estados (incl. FINALIZADA sin reseña →
  "reseñas pendientes"; CANCELADA con quote RECHAZADA; COTIZADA con quote ENVIADA vencida) +
  12 solicitudes de otros clientes + ~28 FINALIZADAS históricas (cada reseña exige su propio
  trabajo finalizado).
- **~48 cotizaciones**, ~14 conversaciones (~60 mensajes, algunos sin leer), **~32 reseñas**
  (el pro seed: 8, promedio ~4.6; algunos pros con 0 → "Nuevo"; 1 OCULTA ligada a un reporte),
  favoritos, 3 reportes (abierto/resuelto/descartado), ~10 entradas de log admin.

## 10. Hitos de implementación

Cada hito termina con la secuencia de verificación (§7) y actualización de PROGRESS.md.

| # | Hito | Contenido / archivos clave | Verificación específica |
|---|---|---|---|
| 1 | **Setup** | Scaffold `create-next-app@15.5.20` (TS, Tailwind 4, ESLint flat, src/, alias @/) con pins de §1; `git init` + .gitignore + `.gitattributes` (`* text=auto`); tokens `@theme` en globals.css + fuente Hanken Grotesk; `scripts/db-start.mjs` (UTF8/locale C, 3 DBs, reuso de instancia) + docker-compose.yml; .env.example; CONTRIBUTING.md; README inicial; TEST_RESULTS.md | lint+typecheck+build; **smoke DB**: db:start → conectar → query → encoding UTF8 verificado |
| 2 | **DB + seed** | schema.prisma completo; migración inicial editada con CHECK `rating BETWEEN 1 AND 5`; `lib/data/cities.ts`; seed.ts completo; placeholders SVG en /public | migrate dev limpio; seed corre 2× (idempotente); spot-check con db:studio/queries; lint+typecheck+build |
| 3 | **Layout + landing + búsqueda + perfil público** | components/ui base; layout público (Navbar/Footer); `/` comercial completa (hero, categorías, destacados, cómo funciona, **confianza, sección pro, FAQ**), `/buscar` (filtros+orden+paginación en searchParams), `/profesionales/[slug]` con "qué pasa después"; `server/data` + `lib/dto.ts` (Decimal→number); MapProvider; `lib/search.ts` (relevancia), haversine, constants | unit: search/haversine/dto/rating; manual mobile; revisión BRAND.md; secuencia completa |
| 4 | **Auth + roles** | Auth.js v5 (split config), registro (crea perfil esqueleto si PRO), login/logout, guards, middleware, rate-limit, layouts de grupo con guard, redirects por rol, páginas /auth/* | integración: registro (hash/único/rol/ADMIN rechazado), authz base, suspensión bloquea login; unit: validators auth |
| 5 | **Onboarding + perfil pro** | Wizard 4 pasos (action por paso, paso derivado de datos), gestión `/pro/perfil`, VerificationRequest automática al publicar, % completitud, re-solicitud tras RECHAZADO | integración: onboarding completa perfil y crea verificación; el perfil aparece en /buscar; manual mobile |
| 6 | **Solicitudes + cotizaciones** | `/cliente/solicitudes/nueva`, detalle cliente/pro, cotizar/re-cotizar (sheet), aceptar/rechazar (transacciones), cancelar, máquina de estados en `lib/`, emails mock | unit: máquinas de estado; integración: authz completa, accept-quote atómico/idempotente, ciclo rechazo→ABIERTA→re-cotización, cancelar rechaza quote |
| 7 | **Dashboards** | `/cliente` y `/pro` (resúmenes, stat-cards, tabs, favoritos, reseñas pendientes), FavoriteButton optimista, bottom-nav/sidebar | integración: favoritos (unicidad, solo propios); manual mobile de ambos dashboards |
| 8 | **Mensajería** | Conversation lazy, MessageThread + composer, marcado readAt al abrir, indicador no-leídos en cards, bloqueo en CANCELADA | integración: solo participantes, bloqueo por estado, readAt |
| 9 | **Reseñas** | Dialog de reseña (detalle + /cliente/resenas), recálculo transaccional, RatingSummary con distribución en perfil | integración: solo FINALIZADA, doble reseña rechazada (action y constraint), recálculo correcto; e2e 01 completo pasa |
| 10 | **Admin** | Las 6 páginas admin, DataTable, acciones con confirm + logAdminAction, moderar reseña recalcula rating, suspensión | integración: actions admin denegadas a no-admin, moderación recalcula; e2e 02 |
| 11 | **E2E + polish + entrega** | Los 3 specs e2e completos; **checklist de seguridad de §6 ítem por ítem**; revisión final de seguridad y producto contra SPEC.md; README completo; limpieza de temporales | lint+typecheck+test+build+**test:e2e** todo en verde; TEST_RESULTS.md final; reporte de entrega |

## 10 bis. Protocolo por hito

**Antes de cada hito**: confirmar que los cambios planificados solo escriben dentro del root del
proyecto.

**Después de cada hito**: (1) actualizar PROGRESS.md; (2) actualizar TEST_RESULTS.md con los
checks corridos y conteos; (3) `git status --short` y confirmación de que todo lo modificado
está dentro del proyecto; (4) si el hito tiene UI: revisión contra BRAND.md — sin textos
genéricos/lorem ipsum, botones específicos, empty states con guía, subtítulos orientativos,
contraste/foco/targets, prueba manual mobile 390px.

**Reglas de entorno permanentes**: sin instalaciones globales (`npm install -g` prohibido), sin
cambios a configuración global de npm/Node/Git/PATH ni variables del sistema, sin secretos ni API
keys reales en el repo, comandos destructivos solo dentro del proyecto, datos de la base embebida
en `./.pgdata`. Si el puerto de la base está ocupado por otro proceso, no se lo mata: se usa otro
puerto (`DB_PORT=55433`).

## 11. Riesgos conocidos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| embedded-postgres (beta) falla en otra máquina | Ya probado en esta; pin exacto; fallback documentado: instalador PostgreSQL oficial o Docker — todo depende solo de DATABASE_URL |
| Procesos postgres.exe huérfanos (cerrar terminal sin Ctrl+C) | db-start detecta/reusa instancia; troubleshooting en README (`taskkill /F /IM postgres.exe`) |
| next-auth beta cambia comportamiento | Pin exacto beta.31; try/catch solo AuthError; re-throw NEXT_REDIRECT |
| Decimal de Prisma en client components | Regla: DTOs convierten siempre; unit test lo verifica |
| Rate limit en memoria no sobrevive reinicios/multi-instancia | Aceptado y documentado; roadmap: tabla Postgres |
| JWT stale (rol/ban con token vigente 7 días) | Acciones sensibles recargan User de DB; documentado |
| Playwright/firewall/puertos en Windows | Puerto 3100 dedicado, build fuera del webServer, prompt de firewall documentado |
