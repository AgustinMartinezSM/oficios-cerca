# OficiosCerca — Progreso

Registro append-only de avance, decisiones, comandos y próximos pasos.

---

## 2026-07-09 — Fases 0–3: exploración, especificación, arquitectura y plan

### Fase 0 — Exploración
- `pwd` → `C:\Proyectos\oficios-cerca`. Carpeta **vacía**; no es repo git todavía.
- Toolchain: Node v24.14.0, npm 11.9.0, pnpm 10.28.1, git 2.53. Package manager elegido: **npm**.
- **Docker NO está instalado** (verificado: no está en PATH ni en Program Files).

### Fases 1–3 — SPEC + PLAN (con revisión cruzada)
- Se corrió un proceso de revisión: 5 specs de área en paralelo (datos, arquitectura,
  seguridad, UX, testing) + 3 revisiones cruzadas (completitud vs. criterios de
  aceptación, sobre-ingeniería, factibilidad técnica). 40 hallazgos, todos resueltos con
  decisiones explícitas en SPEC.md §2 y PLAN.md §2.
- Verificación empírica en esta máquina: `embedded-postgres@18.4.0-beta.17` funciona en
  Windows 11 Home sin admin (initdb 8.5s, PG 18.4 en :5433), **requiere**
  `initdbFlags: ['--encoding=UTF8', '--locale=C']` (el default hereda WIN1252 y rompe con
  caracteres fuera de CP1252).

### Decisiones clave (detalle en SPEC.md §2 y PLAN.md §1–2)
1. DB dev: PostgreSQL real vía embedded-postgres (sin Docker) en puerto 5433 + docker-compose
   equivalente; 3 databases: oficios_dev / oficios_test / oficios_e2e.
2. Pins exactos: next@15.5.20 (no 16), next-auth@5.0.0-beta.31, prisma@6.19.2 (no 7),
   vitest@4.0.18, embedded-postgres@18.4.0-beta.17, bcryptjs@3.0.3. Tailwind v4 (@theme, sin
   tailwind.config).
3. Granularidad geográfica = ciudad (zonas → roadmap). Solicitud siempre dirigida a UN pro.
4. Perfiles listan con onboarding completo aunque no estén verificados (badge = confianza,
   suspensión = moderación). Filtro "Solo verificados" funcional.
5. Ciclo de cotización sin callejones muertos: rechazo/vencimiento → solicitud vuelve a ABIERTA
   y el pro re-cotiza (misma fila). QuoteStatus sin VENCIDA (derivado de expiresAt).
6. Recortes anti-sobre-ingeniería: sin editar solicitudes/cotizaciones, sin cambio de contraseña
   en UI, sin /categorias/[slug], sin capa services, reseña por dialog (sin página propia).

### Archivos creados
- `SPEC.md` (especificación funcional v1.0)
- `PLAN.md` (plan técnico v1.0, 11 hitos)
- `PROGRESS.md` (este archivo)

### Estado
**Esperando aprobación del plan** (Fase 4). No se escribió código de implementación.

### Próximos pasos
- Al recibir "APROBADO: implementá el MVP" → Hito 1 (setup) según PLAN.md §10.

---

## 2026-07-09 — Aprobación recibida + ampliación UX/branding/aislamiento

- **"APROBADO: implementá el MVP"** recibido, con ampliación de reglas (sin segunda aprobación
  requerida salvo contradicción técnica grave).
- Incorporado a los documentos:
  - **BRAND.md creado** (canónico de identidad: propuesta de valor, personalidad, tono, tokens,
    CTAs, empty states, errores, guías, accesibilidad, microcopy).
  - **CONTRIBUTING.md creado** (reglas cortas para futuras sesiones).
  - SPEC.md: sección 11 (prioridad UX/orientación/accesibilidad), landing comercial ampliada
    (confianza + sección pro + FAQ), form de solicitud guiado, "qué pasa después" en perfil.
  - PLAN.md: puertos (app dev 3010, e2e 3100, DB 5433→55433 fallback), alias `npm run e2e`,
    .gitignore obligatorio (incluye la configuración local de herramientas), protocolo por hito (§10 bis:
    chequeo de aislamiento antes, checks+git status+revisión BRAND.md después).
- Decisiones ratificadas por el usuario: DB embebida sin Docker, pins verificados, profesionales
  listan sin verificar (badge = confianza), ciclo de cotización sin callejones muertos,
  solicitud dirigida, sin pagos/realtime/servicios externos.
- Estado: **comenzando Hito 1 — Setup**.

---

## 2026-07-09 — Hito 1 COMPLETADO: Setup del proyecto

- Aislamiento verificado antes del hito: `pwd` = `C:\Proyectos\oficios-cerca`; repo git nuevo
  local (sin remotes); todo lo escrito vive dentro del root del proyecto.
- Creado: package.json (scripts definitivos, deps pinneadas), tsconfig estricto
  (+`noUncheckedIndexedAccess`), eslint flat config (con `react/no-danger` y
  `no-restricted-imports` de `@/server` desde components/lib/hooks), Tailwind v4 con todos los
  tokens de BRAND.md en `globals.css` (@theme), layout raíz con Hanken Grotesk, página
  provisional, `scripts/db-start.mjs` (embedded-postgres UTF8/locale C, detección de puerto
  ocupado sin matar procesos, creación de las 3 DBs, troubleshooting), `scripts/db-reset.mjs`,
  docker-compose.yml equivalente (postgres:18-alpine + initdb args de paridad), .env.example,
  .env local con AUTH_SECRET generado (gitignoreado), .gitignore/.gitattributes, README inicial.
- Desvíos del plan (documentados en TEST_RESULTS): prisma 6.19.3 y vitest 4.1.10 por audit
  (0 critical/high); las 2 moderate restantes son del postcss interno de Next (aceptadas).
- Checks: lint ✅ typecheck ✅ build ✅ smoke DB ✅ (UTF8 verificado con roundtrip real).
- La DB embebida queda corriendo para el Hito 2.
- Próximo: Hito 2 — schema Prisma + migración + seed.

---

## 2026-07-09 — Hito 2 COMPLETADO: Prisma + migración + seed

- Aislamiento verificado: `pwd` = `C:\Proyectos\oficios-cerca`; DB embebida local (:5433, .pgdata).
- `prisma/schema.prisma` completo (19 modelos, 10 enums, según PLAN.md §5 con QuoteStatus sin
  VENCIDA + Quote.rejectReason). Migración `init` con CHECKs manuales (rating 1..5, consistencia
  de Report). `src/lib/data/cities.ts` (10 ciudades AR, fuente única seed+MapProvider).
  6 SVGs de portfolio locales en `/public/images/portfolio`.
- `prisma/seed.ts`: idempotente (verificado con doble corrida), aborta en producción, 31
  usuarios (3 con credenciales conocidas), 24 perfiles (18/4/2 verificación, 6 destacados),
  53 solicitudes cubriendo TODOS los estados (incl. cotización vencida derivada, cancelada con
  quote rechazada, finalizadas sin reseña), 34 reseñas (1 oculta por moderación, excluida del
  promedio), mensajes con no-leídos, favoritos, 3 reportes (abierto/resuelto/descartado), log admin.
- Checks: lint ✅ typecheck ✅ build ✅ seed idempotente ✅ invariantes verificadas ✅.
- Próximo: Hito 3 — UI base + landing + búsqueda + perfil público.

---

## 2026-07-09 — Hito 3 COMPLETADO: landing + búsqueda + perfil público

- Aislamiento verificado (`pwd` ok, todo dentro del proyecto).
- **Lógica pura** (`src/lib`): constants (mapa único enum→label/color/icono + ayudas en lenguaje
  humano), format (ARS, fechas relativas, iniciales, semianonimizado), haversine, rating
  (contrato count 0 → "Nuevo"), search (parseo tolerante de searchParams, relevancia documentada,
  orden por puntuación/cercanía, paginación), dto (mappers puros con conversión Decimal→number y
  reglas de privacidad testeables), images/avatar determinístico.
- **Providers**: MapProvider (interfaz + StaticMapProvider sobre lib/data/cities) con factory.
- **Server**: db singleton (server-only), data/categories, data/professionals (select público
  con lista blanca, búsqueda+orden+paginación, destacados, perfil con "responde rápido"
  computado, reseñas públicas semianonimizadas), data/cities.
- **UI base**: Button (+buttonStyles para links), Badge, Card, Avatar (iniciales
  determinísticas), Skeleton, EmptyState, RatingStars, Select nativo estilizado, CategoryIcon.
- **Páginas**: layout público (Navbar/Footer), landing comercial completa (8 secciones incl.
  confianza, sección pro y FAQ con <details> nativo), /buscar (filtros GET sin JS con <details>
  en mobile y sidebar en desktop, chips de orden, paginación, empty state con salida),
  /profesionales/[slug] (badges, rating con distribución, portfolio, notas de privacidad, CTA
  sticky con "qué pasa después"), 404s propios y error.tsx global.
- Checks: 42 unit tests ✅ lint ✅ typecheck ✅ build ✅ + verificación visual mobile 390px con
  el preview (:3010) y chequeo de privacidad sobre el HTML servido.
- Próximo: Hito 4 — Auth.js v5 + roles + guards + rate limit.

---

## 2026-07-09 — Hito 4 COMPLETADO: auth + roles

- Auth.js v5 (beta.31) con Credentials + JWT: config split edge-safe (config.ts) + completa
  (index.ts con authorize → verifyCredentials: zod + bcryptjs + isActive + timing igualado con
  hash dummy). Módulo augmentation de tipos (role en Session/JWT).
- Guards en server/auth/guards.ts: requireRole (recarga User de DB — isActive y rol real,
  mitiga JWT stale), requireProProfile, requireRoleOrRedirect para layouts, AuthzError.
- Middleware con matcher /cliente|/pro|/admin = solo UX (redirects); autorización real en
  layouts + actions (defensa en profundidad).
- Actions: registrarUsuario (rate limit por IP, zod strict — ADMIN inexistente como valor,
  email único case-insensitive con mensaje anti-enumeración, transacción User+perfil esqueleto
  para PROFESIONAL, autologin y redirect por rol), iniciarSesion (rate limit IP+email, mensaje
  único de credenciales, callbackUrl sanitizado anti open-redirect), cerrarSesion.
- Rate limit en memoria (ventana deslizante) con _reset para tests; password policy 8-72 +
  letra + número; BCRYPT_COST 10 (4 en test).
- UI: login y registro con selector de rol (radio-cards), checklist de contraseña en vivo,
  errores inline accesibles, mostrar/ocultar contraseña; página de errores de Auth.js en
  español; Navbar consciente de sesión con menú nativo y logout; layouts protegidos
  /cliente,/pro,/admin con dashboards mínimos (se completan en hitos 5-10).
- Checks: 79 tests ✅ lint ✅ typecheck ✅ build ✅ + smoke manual del flujo real (login,
  rebotes por rol, logout, callbackUrl) en :3010.
- Decisión documentada: reset de DB de test sin --force-reset (drop/create acotado por SQL +
  migrate deploy) por el guardrail anti-agente de Prisma 6.19.3.
- Próximo: Hito 5 — onboarding profesional + gestión de perfil.

---

## 2026-07-09 — Hito 5 COMPLETADO: onboarding + perfil profesional

- `lib/profile-completeness.ts` (puro): % de completitud, faltantes en lenguaje humano, paso
  inicial derivado de los datos (sin puntero persistido) y `readyToPublish` (los opcionales
  bajan el % pero no bloquean).
- Validators strict por paso (oficio/zonas/presentación); campos sensibles inexistentes en
  los schemas. Actions con guard `requireProProfile` + ownership implícito (solo el perfil
  propio): guardarPasoOficio (slug sigue al nombre SOLO hasta publicar — URLs estables después),
  guardarPasoZonas (ciudad base + hasta 5 zonas + disponibilidad JSON), guardarPasoPresentacion
  (bio 50-600, teléfono opcional + visibilidad), publicarPerfil (valida completitud, marca
  onboardingCompleted, crea VerificationRequest automática idempotente), reenviarVerificacion
  (solo tras RECHAZADO).
- UI: wizard de 4 pasos con barra de progreso, guardado por paso, checkbox-chips accesibles,
  contador de bio, resumen final con copy honesto de verificación; `/pro/perfil` reutiliza los
  mismos forms por sección (acordeón), muestra estado/motivo de verificación con reenvío, link
  "ver como cliente" y cierre de sesión; dashboard pro con % completo y banner de verificación.
- Checks: 90 tests ✅ lint ✅ typecheck ✅ build ✅ + smoke manual del wizard completo en la
  app real (registro → publicar → aparece en búsqueda).
- Próximo: Hito 6 — solicitudes + cotizaciones (el corazón del marketplace).

---

## 2026-07-09 — Hito 6 COMPLETADO: solicitudes + cotizaciones

- `lib/job-request-status.ts`: máquina de estados pura con tabla explícita from→to→actor
  (+ CANCELABLE_STATES, conversationOpen, ListTab). `lib/dto.ts`: deriveQuoteStatus (VENCIDA
  derivada de expiresAt) + toQuoteDTO. EmailProvider (interfaz + consola + factory) con avisos
  en: nueva solicitud, cotización enviada, cotización aceptada, trabajo finalizado.
- Actions transaccionales con ownership en el where: crearSolicitud (dirigida, pro listado,
  email mock), cancelarSolicitud (rechaza quote viva), enviarCotizacion (upsert misma fila,
  validez 7 días, re-cotización tras rechazo/vencida), aceptarCotizacion (atómica + idempotente
  ante doble click), rechazarCotizacion (solicitud vuelve a ABIERTA + motivo), cambiarEstadoTrabajo
  (solo destinatario con quote ACEPTADA, sin saltos).
- UI: form de solicitud guiado (radio-cards de urgencia, nota de privacidad de dirección,
  "gratis y sin compromiso"), listas con tabs por estado + badges + no-leídos, detalle cliente
  (estado explicado, QuoteCard con aceptar/rechazar en dialog nativo con motivo opcional,
  cancelar con confirmación), detalle pro (dirección solo acá con nota de confidencialidad,
  cotizar/re-cotizar en dialog, botones de avance de trabajo con confirmación).
- **Bug encontrado en smoke y corregido**: loop de redirects con JWT stale (usuario borrado/
  suspendido) — getSessionUser ahora verifica contra DB; regresión testeada.
- Checks: 118 tests ✅ lint ✅ typecheck ✅ build ✅ + smoke manual del flujo aceptación real.
- Próximo: Hito 7 — dashboards completos + favoritos.

---

## 2026-07-09 — Hito 7 COMPLETADO: dashboards + favoritos

- Favoritos: action toggle (solo CLIENTE, clientId de sesión, idempotente, perfil listado),
  data propia por cliente, FavoriteButton optimista (useOptimistic) en el perfil público.
- Perfil público ahora consciente de sesión: corazón para clientes; CTA "Pedir presupuesto"
  solo para clientes/anónimos (PRO/ADMIN ven nota explicativa).
- DashboardNav responsivo: bottom-nav mobile (5 ítems cliente / 3 pro, targets 44px+,
  safe-area) + sidebar desktop, aplicado a los layouts de cliente y pro.
- Dashboard cliente completo: saludo, CTA buscar, reseñas pendientes accionables, últimas 3
  solicitudes. Páginas /cliente/favoritos, /cliente/resenas (pendientes + publicadas, con
  aviso si una fue ocultada por moderación), /cliente/perfil (datos propios + logout).
- Dashboard pro completo: banner verificación, 4 stat-cards (solicitudes nuevas, cotizaciones
  enviadas, puntuación, % perfil) con CTAs de siguiente paso, últimos leads.
- Checks: 122 tests ✅ lint ✅ typecheck ✅ build ✅ + smoke visual mobile.
- Próximo: Hito 8 — mensajería.

---

## 2026-08-04 — Hito 8 COMPLETADO: mensajería

- `server/data/messages.ts`: `getParticipantContext` resuelve "¿este usuario es parte de esta
  solicitud?" (cliente dueño o user del profesional destinatario) y devuelve null si no —
  única fuente de autorización de la mensajería, usada por lectura y escritura.
- Actions: `enviarMensaje` (guard de participante, conversación creada lazy con el primer
  mensaje vía upsert, bloqueo si la solicitud está CANCELADA, rate limit de escritura) y
  `marcarMensajesLeidos` (marca solo los mensajes del OTRO participante, silencioso ante
  no-participantes para no confirmar existencia).
- UI: hilo estilo chat con burbujas propias/ajenas, atribución "Vos"/nombre, fechas relativas,
  composer accesible, botón de actualización manual (sin realtime, decisión ratificada #7) y
  marcado de leídos al montar. Integrado en el detalle de solicitud de cliente y de profesional.
- **Incidencia de entorno**: el puerto 5433 quedó tomado por otro PostgreSQL ajeno al proyecto;
  no se mató ningún proceso (regla de aislamiento) y se levantó el cluster en 55433.
- **Bug corregido**: el global-setup de los tests no leía `.env`, por lo que el fallback de
  puerto documentado no funcionaba para la suite. Ahora usa `process.loadEnvFile()`.
- Checks: 127 tests ✅ lint ✅ typecheck ✅ build ✅ + envío real de mensaje verificado en la app.
- Próximo: preparación del repo para publicación (auditoría + README público).

---

## 2026-08-04 — Preparación para publicar el repo

Decisión del usuario: publicar el repositorio en GitHub y presentar el proyecto en LinkedIn como
**MVP en desarrollo** (8 de 11 hitos), sin esperar a terminar reseñas, admin y e2e.

- **Auditoría de pre-publicación** en cuatro frentes con revisión cruzada:
  16 hallazgos confirmados de 31 reportados (15 descartados). Detalle y correcciones en
  TEST_RESULTS.md. Los más serios: el guard del seed no protegía nada, un test de privacidad que
  no podía fallar, y un CTA de reseñas que era un callejón sin salida.
- **README reescrito para audiencia externa**: qué es y por qué existe, estado real y honesto con
  tabla de hitos, capturas, diagrama del modelo de datos (mermaid), decisiones técnicas con su
  porqué, instrucciones de instalación desde cero y credenciales de prueba.
- **Capturas automatizadas**: `scripts/capturas.mjs` genera las 7 imágenes del README con
  Playwright (`npm run capturas`), así se regeneran cuando cambia la interfaz.
- **Higiene para repo público**: LICENSE MIT; se quitaron del árbol las referencias al entorno
  local del autor y a otro proyecto privado; se eliminaron los scripts `e2e`/`test:e2e` que
  apuntaban a una configuración de Playwright todavía inexistente.
- Playwright instalado con los navegadores dentro del proyecto (`.playwright/`, gitignoreado)
  para no tocar la caché global del sistema.
- **Pendiente de decisión del usuario**: el historial de git conserva, en dos commits, el nombre
  del otro proyecto privado (dentro de las reglas de aislamiento que documentaban CONTRIBUTING.md y
  PLAN.md). Limpiarlo requiere reescribir el historial, que es destructivo — no se hizo sin
  aprobación explícita.
- Estado: **repo listo para publicar**. Falta ejecutar el push, que requiere confirmación.
