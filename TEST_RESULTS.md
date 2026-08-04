# OficiosCerca — Resultados de verificación

Registro append-only: un bloque por hito, con comandos ejecutados y resultados reales.
Regla: si algo falla, el hito no se declara terminado; se registra el fallo y el fix.

---

## Hito 1 — Setup del proyecto — 2026-07-09

Entorno: Windows 11 Home, Node v24.14.0, npm 11.9.0

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| install | npm install (pins exactos) | PASS | 429 paquetes; next@15.5.20, next-auth@5.0.0-beta.31, @prisma/client@6.19.3, prisma@6.19.3, vitest@4.1.10, embedded-postgres@18.4.0-beta.17, bcryptjs@3.0.3 |
| audit | npm audit | ACEPTADO | 0 critical/high tras bumps (prisma 6.19.2→6.19.3 por `effect`, vitest 4.0.18→4.1.10 por CVE del UI server). Quedan 2 moderate: postcss empaquetado DENTRO de next (build-time, sin fix en ninguna versión de Next) — documentado en README |
| lint | npm run lint | PASS | 0 errores, 0 warnings |
| typecheck | npm run typecheck | PASS | 0 errores |
| build | npm run build | PASS | 2 rutas estáticas, First Load JS 103 kB |
| smoke DB | npm run db:start | PASS | initdb con `--encoding=UTF8 --locale=C`; PostgreSQL 18.4 en localhost:5433 (solo loopback); `server_encoding=UTF8`; databases oficios_dev/test/e2e creadas; datadir `./.pgdata` dentro del proyecto |
| roundtrip UTF-8 | query con "ñandú año 😀 albañilería" | PASS | idéntico ida y vuelta |

Notas:
- Decisión registrada: vitest 4.1.10 (en vez del 4.0.18 planificado) para eliminar la CVE
  crítica del UI server. La regresión CJS de 4.1 afecta imports directos de `pg`, que nuestros
  tests no hacen (Prisma 6 usa engine propio). Si aparece al escribir integración → volver a
  4.0.18 y documentar (la CVE no nos aplica: no instalamos @vitest/ui).
- e2e: N/A (no hay flujo todavía).

## Hito 2 — Prisma + migración + seed — 2026-07-09

Entorno: Windows 11 Home, Node v24.14.0, npm 11.9.0, PostgreSQL embebido 18.4 (:5433)

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| schema | npx prisma validate | PASS | 19 modelos, 10 enums |
| migración | npx prisma migrate dev (init) | PASS | + CHECKs manuales: rating 1..5 y consistencia de target en Report |
| seed 1ª corrida | npm run db:seed | PASS | 31 usuarios, 24 perfiles, 53 solicitudes, 50 cotizaciones, 34 mensajes, 34 reseñas, 8 favoritos, 3 reportes, 24 verificaciones |
| seed 2ª corrida | npm run db:seed | PASS | Idempotente: números idénticos |
| spot-checks | queries de invariantes | PASS | pro seed 4.75★/8 reseñas/VERIFICADO/destacado; reseña oculta excluida del promedio (clima-sur 3.5/4); perfil sin reseñas = 0/0 ("Nuevo"); estados: 3 ABIERTA, 5 COTIZADA, 3 ACEPTADA, 2 EN_PROGRESO, 38 FINALIZADA, 2 CANCELADA; verificación 18/4/2; 6 destacados; 2 mensajes sin leer; 1 cotización vencida; 4 finalizadas sin reseña |
| lint | npm run lint | PASS | 0 errores |
| typecheck | npm run typecheck | PASS | 0 errores |
| build | npm run build | PASS | |

Notas:
- Fix durante el hito: default de `expiresAt` (7 días desde creación) — el valor inicial vencía
  cotizaciones ENVIADA viejas sin querer; y pool de ratings del pro destacado (4.0 → 4.75).
- test: N/A (los primeros unit tests llegan con la lógica del Hito 3).

## Hito 3 — Landing + búsqueda + perfil público — 2026-07-09

Entorno: Windows 11 Home, Node v24.14.0, DB embebida corriendo (:5433)

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| unit | npm run test:unit | PASS | 4 archivos, 42 tests, 361ms (haversine, search/orden/paginación, DTOs/privacidad, formatos/rating) |
| lint | npm run lint | PASS | 0 errores |
| typecheck | npm run typecheck | PASS | tras fixes: .next stale, buttonStyles() opcional, passWithNoTests a nivel raíz |
| build | npm run build | PASS | /, /buscar, /profesionales/[slug] dinámicas (ƒ) |
| visual mobile 390px | preview en :3010 | PASS | landing (hero, buscador, categorías con conteos reales, destacados, cómo funciona, confianza, sección pro, FAQ), /buscar con filtros/orden/badges/rating, perfil con badges + portfolio + CTA sticky |
| privacidad en HTML real | fetch /profesionales/pinturas-benitez (teléfono OCULTO) | PASS | HTML sin teléfono (4555) ni emails (@oficios.local) |

Revisión BRAND.md del hito: CTAs específicos ("Buscar profesionales", "Pedir presupuesto"),
subtítulos orientativos en cada página, empty state de búsqueda con acción, badges con
color+texto+icono (nunca solo color), sin lorem ipsum ni placeholders técnicos, foco visible,
selects nativos con label. Sin hallazgos pendientes.

## Hito 4 — Auth + roles — 2026-07-09

Entorno: Windows 11 Home, Node v24.14.0, DB embebida (:5433)

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| test | npm run test | PASS | 7 archivos, **79 tests** (58 unit + 21 integración). Integración: registro (hash bcrypt, email case-insensitive, perfil esqueleto PRO, ADMIN rechazado, rate limit 6º intento), guards (sin sesión, rol equivocado, token adulterado vs DB, suspendido, requireProProfile), verifyCredentials (ok/errónea/inexistente/suspendida) |
| lint | npm run lint | PASS | tras eximir components/layout (shells server-side) de no-restricted-imports, documentado |
| typecheck | npm run typecheck | PASS | + @types/pg |
| build | npm run build | PASS | 11 rutas + middleware (87 kB) |
| smoke manual en app real (:3010) | login/roles/logout | PASS | login cliente@ → /cliente ("Hola, Carla"); CLIENTE a /admin y /pro → rebota a /cliente; logout → /; anónimo a /cliente → /auth/login?callbackUrl=%2Fcliente |

Notas:
- **Cambio de enfoque en DB de test** (guardrail de Prisma 6.19.3 para agentes sobre
  `db push --force-reset`): el global-setup ahora recrea SOLO `oficios_test` vía SQL directo
  (con asserts de hostname local y sufijo `_test`) y aplica las migraciones reales con
  `prisma migrate deploy` (no destructivo). Mejor paridad con dev y sin flags peligrosos.
- next-auth se mockea en integración (su env.js importa next/server); la identidad se simula
  solo vía el módulo @/server/auth como estaba planificado.

## Hito 5 — Onboarding + perfil profesional — 2026-07-09

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| test | npm run test | PASS | 9 archivos, **90 tests**. Nuevos: profile-completeness (unit, paso derivado de datos) + onboarding (integración: flujo completo publica y lista en búsqueda, VerificationRequest automática sin duplicar, incompleto → faltantes, categorías inactivas rechazadas, CLIENTE denegado, mass-assignment no altera verificación/rating, reenviar solo tras RECHAZADO) |
| lint | npm run lint | PASS | regla no-restricted-imports refinada: se permite @/server/actions/* desde client components (referencia RPC, patrón canónico); internos (data/db/auth/rate-limit) siguen prohibidos |
| typecheck | npm run typecheck | PASS | |
| build | npm run build | PASS | + /pro/onboarding, /pro/perfil |
| smoke manual (:3010) | registro pro → wizard 4 pasos → publicar | PASS | perfil nuevo aparece en /buscar?categoria=carpinteria&ciudad=cordoba inmediatamente; mensaje de éxito en /pro; usuario demo eliminado después |

Revisión BRAND.md: pasos con progreso visible y subtítulos orientativos, ayudas bajo cada
campo, nota de privacidad del teléfono, aviso honesto de verificación ("puede demorar unos
días"), contador de bio en vivo, máximo de oficios explicado al llegar al límite.

## Hito 6 — Solicitudes + cotizaciones — 2026-07-09

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| test | npm run test | PASS | 12 archivos, **118 tests**. Unit: matriz COMPLETA de la máquina de estados (positiva + negativa exhaustiva). Integración: crearSolicitud (clientId server-side, pro no listado rechazado, PROFESIONAL denegado), anti-IDOR (cliente/pro ajenos → null; el destinatario sí ve la dirección), cancelar (transacción + quote RECHAZADA; ajena y EN_PROGRESO denegadas), cotizar (destinatario único, vencimiento a 7 días, doble cotización bloqueada), ciclo rechazo→ABIERTA→re-cotización en la MISMA fila, aceptar (transacción atómica + doble click idempotente + vencida no aceptable + solo dueño), estados de trabajo (sin saltos, solo con quote ACEPTADA) |
| lint / typecheck / build | — | PASS | +5 rutas del flujo; fix: ListTab movido a lib (regla de imports), uniones discriminadas en transacciones |
| smoke manual (:3010) | flujo real con seed | PASS | lista del cliente con badges/no-leídos/tabs; detalle COTIZADA con QuoteCard; dialog nativo de confirmación; aceptar → estado "Aceptada" con explicación humana; seed restaurado después |

**Bug real encontrado y corregido durante el smoke**: un JWT vigente de un usuario borrado o
suspendido producía un loop infinito de redirects (/pro ↔ /auth/login) porque el layout de auth
solo miraba el token. Fix: `getSessionUser()` verifica SIEMPRE contra la DB (existe + isActive).
Test de regresión agregado (usuario borrado → sesión nula).

Microcopy corregido en revisión BRAND: concordancia del badge ("Cotización enviada") y ayuda de
estado con perspectiva del pro que se mostraba al cliente.

## Hito 7 — Dashboards + favoritos — 2026-07-09

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| test | npm run test | PASS | 13 archivos, **122 tests**. Nuevos: favoritos (toggle idempotente con PK compuesta, solo CLIENTE, clientId de sesión, solo propios, perfil no listado rechazado) |
| lint / typecheck / build | — | PASS | |
| smoke manual mobile 390px (:3010) | /cliente + favoritos | PASS | dashboard con saludo, CTA principal, card de reseña pendiente ("¿Cómo te fue?"), últimas solicitudes con badges, bottom-nav de 5 ítems; /cliente/favoritos lista los 3 favoritos seed |

Revisión BRAND.md: cada página de dashboard con subtítulo orientativo; lo accionable primero
(reseñas pendientes arriba); stat-cards del pro con próximos pasos ("Responder ahora →",
"Completar mi perfil →"); favoritos con corazón optimista accesible (aria-pressed).

## Hito 8 — Mensajería — 2026-08-04

| Paso | Comando | Resultado | Detalle |
|---|---|---|---|
| test | npm run test | PASS | 14 archivos, **127 tests**. Nuevos (mensajes): conversación lazy con el primer mensaje, ida y vuelta cliente↔pro con atribución correcta, tercero excluido de lectura Y escritura, bloqueo de escritura con solicitud CANCELADA (lectura sigue disponible), marcado de leídos solo de mensajes ajenos, validación de cuerpo vacío/excedido |
| lint / typecheck / build | — | PASS | build limpio tras `rm -rf .next`, 19 rutas |
| smoke manual (:3010) | envío real de mensaje | PASS | hilo renderiza con "Vos"/nombre del otro y fecha relativa; mensaje enviado aparece como 5ª burbuja atribuida a "Vos · hoy"; input se limpia solo; seed restaurado después |

Incidencia de entorno resuelta durante el hito: el puerto 5433 quedó ocupado por **otro**
PostgreSQL ajeno al proyecto (PIDs 480/25592, credenciales distintas). Siguiendo la regla de
aislamiento no se mató ningún proceso: el cluster se levantó en **55433** vía `DB_PORT=55433`
y se actualizó el `.env` local.

**Bug corregido a raíz de eso**: `tests/integration/global-setup.ts` no cargaba `.env`, así que
ignoraba el puerto configurado y fallaba con un error de conexión confuso — el fallback
documentado en el README ("si 5433 está ocupado, usá otro puerto") estaba roto para los tests.
Ahora carga `.env` con `process.loadEnvFile()` antes de derivar la URL de test.

## Auditoría de pre-publicación — 2026-08-04

Antes de publicar el repo se corrió una auditoría en cuatro frentes (secretos y datos
personales, calidad del código expuesto, veracidad de la documentación, primera impresión), con
revisión cruzada de cada hallazgo grave: **31 hallazgos graves reportados, 16 confirmados
y 15 descartados** por los revisiones. Correcciones aplicadas:

| Hallazgo | Corrección |
|---|---|
| El guard del seed dependía de `NODE_ENV`, que el proyecto nunca define: en la práctica nunca frenaba nada y el seed crea un ADMIN con contraseña publicada en el README | Guard de **destino**: aborta si `DATABASE_URL` no apunta a un host local, salvo `SEED_CONFIRM=1`. Mismo criterio que ya usaba el global-setup de tests |
| Test de privacidad de DTOs que no podía fallar: el fixture no contenía los campos que decía verificar | El fixture ahora trae email, hash y dirección reales; se asserta que no aparezcan ni las claves ni los valores, con una precondición que impide volver al test vacío |
| Test de `cambiarEstadoTrabajo` que pasaba por la razón equivocada (fallaba por la máquina de estados, no por el guard que decía probar) | Separado en dos: el nuevo crea una solicitud ACEPTADA con cotización ENVIADA, donde solo el guard puede frenar |
| La interfaz ofrecía «Dejá tu reseña» y llevaba a una página sin formulario (Hito 9 pendiente): callejón sin salida | CTA cambiado a «Ver solicitud» + aviso honesto de que las reseñas están en camino, en los dos puntos de entrada |
| `ConfirmForm` con `id="confirm-title"` fijo: hasta tres diálogos con el mismo id rompían `aria-labelledby` | Id generado con `useId()` |
| `getSessionUser()` consultaba la base una vez por llamada (layout + página + cada guard) | Envuelto en `cache()` de React: una consulta por request, sin perder la verificación contra la base |
| `PLAN.md` declaraba versiones fijadas que ya no coincidían con `package.json` | Tabla actualizada (Prisma 6.19.3, Vitest 4.1.10) con la razón del bump |
| `SPEC.md` y `PLAN.md` seguían encabezados como "pendiente de aprobación" con 8 hitos hechos | Encabezados actualizados al estado real |
| Comentario que afirmaba que el registro no revela si un email existe, cuando sí lo hace | Comentario y SPEC corregidos: la no-enumeración es estricta en el login; en el registro se prioriza la usabilidad. Comportamiento sin cambios |
| Sin integración continua que respalde los tests | `.github/workflows/ci.yml`: lint, typecheck, tests (con PostgreSQL de servicio) y build |
| `isQuoteExpired` duplicaba la regla de vencimiento y era código muerto | Eliminado; la regla vive solo en `deriveQuoteStatus` |
| Redirect con `?aviso=elegi-profesional` que la página destino nunca leía | `/buscar` ahora muestra el aviso explicando por qué se redirigió |
| Navegación interna con `<a href>` en el onboarding | Reemplazado por `next/link` |
| `CONTRIBUTING.md` y `CONTRIBUTING.md` duplicados byte a byte, con reglas del entorno local del autor y el nombre de otro proyecto privado | `CONTRIBUTING.md` reescrito como convenciones del proyecto; `CONTRIBUTING.md` queda como puntero de una línea; referencias al otro proyecto eliminadas del árbol |

Verificación final tras las correcciones: lint ✅ · typecheck ✅ · **128 tests** ✅ · build ✅ ·
verificación manual en el navegador del aviso de búsqueda y del nuevo CTA de reseñas.

Nota de entorno: correr `npm run build` mientras `npm run dev` está activo corrompe el directorio
`.next` compartido (la app queda sin estilos o tira `Unexpected end of JSON input`). No es un bug
del código: se resuelve parando el servidor, borrando `.next` y reiniciando.
