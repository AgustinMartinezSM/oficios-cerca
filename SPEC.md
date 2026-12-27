# OficiosCerca — Especificación funcional (MVP)

> Versión 1.0 — 2026-07-09. Estado: **aprobada e implementada** — hitos 1 a 8 completos, 9 a 11
> pendientes (ver PLAN.md §10 para el plan técnico y los hitos).
> Consolida el análisis de las cinco áreas del producto (datos, arquitectura, seguridad, UX,
> testing) contra los criterios de aceptación, y resuelve las contradicciones entre ellas con
> decisiones explícitas (sección 2).

---

## 1. Visión

Marketplace local mobile-first para encontrar profesionales de oficios (electricistas, plomeros,
gasistas, albañiles, pintores, técnicos de aire, cerrajeros, jardineros, instaladores, etc.) por
ciudad. Los clientes buscan, ven perfiles, piden presupuesto a un profesional elegido, conversan,
reciben cotización, aceptan, y al finalizar el trabajo dejan reseña. Los profesionales completan
perfil, definen categorías y ciudades de trabajo, reciben solicitudes y cotizan. Un admin modera
categorías, usuarios, verificaciones, reseñas y reportes.

Español neutro con voseo argentino suave. Contexto: Argentina.

## 2. Supuestos y decisiones explícitas

Decisiones tomadas donde el brief admitía más de una lectura o donde los criterios de las
distintas áreas entraban en conflicto:

1. **Granularidad geográfica = ciudad** (sin barrios/zonas en MVP). El catálogo de ciudades es
   cerrado y seedeado con lat/lng; la "cercanía aproximada" es haversine entre ciudades. `Zone`
   como hija de `City` queda en roadmap (migración aditiva).
2. **La solicitud de presupuesto siempre va dirigida a un profesional elegido** (no hay listado
   público de solicitudes). El cliente puede mandar el mismo pedido a hasta tres: se crea una
   solicitud por profesional, unidas por `groupId`, y cada uno ve solo la suya. Al aceptar un
   presupuesto, las demás se cierran con `notChosen` y sus profesionales lo ven en su panel.
3. **Publicación vs verificación**: un perfil con onboarding completo **lista públicamente aunque
   no esté verificado** (el brief exige el filtro "verificado", que solo tiene sentido si listan
   no-verificados). El badge "Verificado" es señal de confianza que otorga el admin, no una
   compuerta de publicación. La moderación real es la suspensión de cuenta (`isActive=false`),
   que sí saca de listados. RECHAZADO lista sin badge y puede re-solicitar verificación.
4. **Una cotización por profesional por solicitud** (fila única, garantizada por constraint).
   "Vencida" es un estado **derivado** (`expiresAt < now`), no persistido.
5. **Ciclo sin callejones muertos**: si el cliente rechaza la cotización (motivo opcional) o esta
   vence, la solicitud vuelve a ABIERTA y el profesional puede re-cotizar (actualiza su misma
   cotización). Cancelar una solicitud rechaza en la misma transacción la cotización viva.
6. **Mensajería embebida** en el detalle de la solicitud (tab "Mensajes"), sin inbox global.
   Se bloquea solo con solicitud CANCELADA. No-leídos: `Message.readAt`, marcado al abrir el
   hilo; indicador (punto) en las cards de solicitud. Sin badge global en la navegación.
7. **Registro de profesional crea el perfil esqueleto** (PENDIENTE, onboarding incompleto) en la
   misma transacción; el onboarding lo completa; al publicar el onboarding se crea
   automáticamente la solicitud de verificación. Re-solicitud manual solo tras RECHAZADO.
8. **Reseñas**: una por trabajo FINALIZADO (constraint en DB), rating 1–5 entero, promedio
   denormalizado y recalculado en transacción (excluye ocultas). `ratingCount = 0` ⇒ la UI
   muestra "Nuevo" y nunca lee el promedio. Display con 1 decimal.
9. **Contraseñas**: mínimo 8 / máximo 72, al menos 1 letra y 1 número. bcryptjs cost 10
   (constante única; 4 en tests).
10. **Relevancia** (orden default de búsqueda): coincidencia exacta de categoría+ciudad primero,
    luego verificado, luego rating promedio desc, luego cantidad de reseñas desc, luego recencia.
    Implementada como función pura testeable.
11. **Sin datos externos obligatorios**: DB local (PostgreSQL embebido o Docker), imágenes
    placeholder locales, emails a consola, mapa estático. Cero API keys.
12. Recortes deliberados para no inflar el MVP (ninguno rompe un criterio de aceptación):
    no se edita una solicitud ya creada (se cancela y se crea otra), no se edita una cotización
    ENVIADA (solo re-envío tras rechazo/vencimiento), sin cambio de contraseña en UI, sin páginas
    por categoría (las cards linkean a `/buscar?categoria=`), el teléfono visible se muestra
    directo (la protección es el opt-in del profesional).

## 3. Roles

- **CLIENTE**: busca, pide presupuesto, conversa, acepta cotizaciones, reseña, guarda favoritos, reporta.
- **PROFESIONAL**: completa perfil/onboarding, recibe solicitudes, cotiza, cambia estado del trabajo, conversa, reporta.
- **ADMIN**: modera categorías, usuarios (suspender/reactivar), verificaciones, reseñas y reportes. Solo existe por seed; el rol ADMIN jamás es registrable ni asignable por UI.

## 4. Máquina de estados

### JobRequest (fuente de verdad del workflow)

```
ABIERTA ──(pro cotiza)──────────────► COTIZADA
COTIZADA ─(cliente acepta)──────────► ACEPTADA
COTIZADA ─(cliente rechaza la cotización)─► ABIERTA   (quote → RECHAZADA, motivo opcional)
ACEPTADA ─(pro empieza)─────────────► EN_PROGRESO
EN_PROGRESO ─(pro termina)──────────► FINALIZADA      (habilita reseña del cliente)
{ABIERTA|COTIZADA|ACEPTADA} ─(cliente dueño o admin)─► CANCELADA
                                                       (quote ENVIADA/ACEPTADA → RECHAZADA)
```

Toda otra transición es inválida y se rechaza server-side (la UI además la oculta). Las
transiciones multi-tabla (aceptar, rechazar, cancelar, finalizar+reseña) son transaccionales.

### Quote

`ENVIADA → ACEPTADA` (cliente) · `ENVIADA → RECHAZADA` (cliente rechaza, o sistema al cancelar).
"Vencida" = `status ENVIADA && expiresAt < now` (derivado; no aceptable, re-enviable por el pro).
Re-envío tras RECHAZADA o vencida: actualiza la misma fila → ENVIADA con nuevos datos, y la
solicitud vuelve a COTIZADA.

### Verificación del profesional

`PENDIENTE → VERIFICADO | RECHAZADO` (solo admin, con motivo si rechaza). Tras RECHAZADO el pro
puede re-solicitar (nueva VerificationRequest; el perfil vuelve a PENDIENTE).

## 5. Módulos funcionales

### 5.1 Landing pública (`/`)
La pantalla más comercial: debe parecer la web de un producto real. Secciones en orden mobile:
1. Hero "Encontrá un profesional de confianza cerca tuyo" + subtítulo orientativo + buscador
   (categoría, ciudad, toggle urgencia 24h) → `/buscar`. CTA principal "Buscar profesionales".
2. Categorías populares (grilla con conteo de profesionales) → `/buscar?categoria=`.
3. Profesionales destacados (verificados con mejor rating).
4. "Cómo funciona" en 3 pasos (buscar → pedir presupuesto → comparar y elegir).
5. **Sección de confianza**: verificación por el equipo, reseñas de clientes reales, datos
   privados protegidos (3 bloques con icono + texto tranquilizador).
6. **Sección para profesionales**: beneficios (clientes de tu zona, gratis en el MVP, perfil
   con reseñas) + CTA secundario "Sumate como profesional" → registro con rol preseleccionado.
7. **FAQ simple** (acordeón nativo `<details>`): ¿Cuánto cuesta? ¿Estoy obligado a contratar?
   ¿Quién ve mis datos? ¿Cómo se verifica a los profesionales? ¿Cómo dejo una reseña?
8. Footer claro (Buscar, Registrarme, Ingresar, "OficiosCerca — hecho en Argentina").
Render dinámico (lee DB).

### 5.2 Búsqueda (`/buscar`)
Estado 100% en searchParams: `?categoria=&ciudad=&rating=&verificado=&urgencias=&orden=&pagina=`.
Filtros (sheet mobile / sidebar desktop): categoría, ciudad, rating mínimo (3+/4+/4.5+), "Solo
verificados", "Atiende urgencias 24h". Orden: relevancia (default) / mejor puntuación / más cerca
(haversine desde la ciudad buscada). Listan: perfiles con onboarding completo y cuenta activa.
Cards con avatar, nombre comercial, badges, categorías, rating o "Nuevo", ciudades. Empty state
con acción ("Quitar filtros" + sugerencia). Paginación simple.

### 5.3 Perfil profesional público (`/profesionales/[slug]`)
Nombre comercial, avatar, badges (Verificado, Responde rápido —computado—, Urgencias 24h), rating
+ distribución + reseñas visibles (autor semianonimizado "María G."), descripción, años de
experiencia, teléfono solo si `phoneVisible`, categorías, ciudades de trabajo, portfolio
placeholder, "Reportar este perfil". CTA sticky "Pedir presupuesto" (anónimo → login con retorno;
PROFESIONAL/ADMIN → deshabilitado con tooltip) acompañado de la explicación de qué pasa después:
"Le contás qué necesitás, te responde con un presupuesto y lo charlan por mensajes. Gratis y sin
compromiso." Favorito (corazón) solo cliente logueado.
**Nunca**: email, direcciones, teléfono oculto.

### 5.4 Registro / login (`/auth/registro`, `/auth/login`)
Registro con selector de rol (cards radio: cliente / profesional; `?rol=` preselecciona).
Campos: nombre, email, contraseña (checklist visible: 8+ caracteres, 1 letra y 1 número).
PROFESIONAL → crea perfil esqueleto y redirige a `/pro/onboarding`; CLIENTE → `returnTo || /cliente`.
Login con mensaje de error único genérico (anti-enumeración: nunca revela si el email existe) y
redirect por rol. En el registro el compromiso es el inverso y deliberado: si el email ya está
tomado se lo decimos, porque si no la persona no sabe qué corregir. Logout con confirm.
Errores de Auth.js legibles en español. Rate limit: login 5/15min por IP+email, registro 5/h por IP.

### 5.5 Onboarding profesional (`/pro/onboarding`)
4 pasos, guardado por paso (server action c/u), paso inicial derivado de los datos ya cargados
(sin puntero persistido): (1) oficio: nombre comercial, categorías (1–3), años de experiencia;
(2) dónde: ciudad base + ciudades donde trabaja, urgencias 24h, disponibilidad simple (días +
franjas); (3) presentación: descripción (50–600), teléfono + toggle visibilidad (default oculto),
portfolio placeholder; (4) revisión y publicar → perfil listado + VerificationRequest automática.
Copy del paso 4: "Tu perfil ya aparece en las búsquedas. La insignia Verificado la revisa nuestro
equipo y puede demorar unos días."

### 5.6 Solicitud de presupuesto (`/cliente/solicitudes/nueva?pro=[slug]`)
Solo CLIENTE, siempre dirigida al profesional del query param (sin `?pro=` válido → redirect a
`/buscar` con toast). Form en una página, guiado paso a paso con ayudas visibles:
título de página "Contanos qué necesitás" + subtítulo "No hace falta que sea perfecto; el
profesional puede pedirte más detalles." Campos: categoría (preseleccionada con la principal del
pro), título (≤80, con ejemplo), descripción (20–1000, con ayuda), ciudad, dirección aproximada
opcional (nota de privacidad: "Solo la ve este profesional. Nunca aparece en público."), urgencia
(NORMAL / URGENTE_24H como radio-cards explicadas), ventana horaria (mañana/tarde/noche/flexible),
presupuesto estimado opcional ("Si no sabés, dejalo vacío. El profesional te va a cotizar."),
adjuntos placeholder deshabilitado. Éxito → detalle de la solicitud + toast que explica el paso
siguiente. Email mock al profesional.

### 5.7 Dashboard cliente (`/cliente/*`)
- `/cliente`: saludo, CTA buscar, últimas 3 solicitudes con estado, reseñas pendientes destacadas.
- `/cliente/solicitudes`: tabs Todas/Activas/Finalizadas/Canceladas; cards con estado, urgencia,
  cotización, punto de mensajes sin leer.
- `/cliente/solicitudes/[id]`: detalle con tabs Detalle / Cotización / Mensajes (ver 5.9/5.10);
  aceptar/rechazar cotización, cancelar solicitud, dejar reseña si FINALIZADA.
- `/cliente/favoritos`: grilla de favoritos (quitar optimista con "Deshacer").
- `/cliente/resenas`: pendientes (FINALIZADAS sin reseña, CTA a dialog) + publicadas.
- `/cliente/perfil`: nombre, email (lectura), cerrar sesión.

### 5.8 Dashboard profesional (`/pro/*`)
- `/pro`: banner de verificación según estado; stat-cards: solicitudes nuevas, cotizaciones
  enviadas, puntuación, % perfil completo; lista de leads nuevos (ciudad sí, dirección NO).
- `/pro/solicitudes`: tabs Nuevas/Cotizadas/En curso/Finalizadas + estado de mi cotización.
- `/pro/solicitudes/[id]`: detalle del lead — único lugar donde el pro ve la dirección aproximada
  (con nota "El cliente compartió esta dirección solo con vos") — cotizar (sheet: precio,
  descripción, disponibilidad, tiempo estimado opcional), re-cotizar tras rechazo/vencimiento,
  "Empezar trabajo" y "Marcar como finalizado" (confirms), tab Mensajes.
- `/pro/perfil`: edición por secciones (las del onboarding) + preview "Ver como cliente" +
  estado de verificación (+ re-solicitar si RECHAZADO) + cerrar sesión.

### 5.9 Mensajería
Conversación 1:1 con la solicitud (se crea con el primer mensaje). Solo los dos participantes
leen/escriben; admin solo lectura vía resolución de reportes. Bloqueada si CANCELADA. Sin
realtime: botón "Actualizar" + revalidación al enviar. Burbujas estilo chat, texto plano escapado.
`readAt` se marca al abrir el hilo (action disparada al montar).

### 5.10 Reseñas
Solo el cliente dueño, solo con solicitud FINALIZADA, una por trabajo (constraint DB + action).
Rating 1–5 (input de estrellas accesible) + comentario. Promedio y conteo denormalizados en el
perfil, recalculados en la misma transacción (crear/ocultar/restaurar). Ocultas por admin salen
del listado y del promedio. Sin edición/borrado por el autor en MVP.

### 5.11 Admin (`/admin/*`)
- `/admin`: métricas (usuarios por rol, solicitudes por estado, verificaciones pendientes
  destacadas, reportes abiertos).
- `/admin/categorias`: tabla + crear/editar (dialog) + activar/desactivar (nunca delete físico).
- `/admin/usuarios`: tabla con búsqueda y filtro por rol; suspender/reactivar con confirm
  (suspendido: no lista, no loguea, sesiones existentes bloqueadas en acciones sensibles).
- `/admin/verificaciones`: cola de PENDIENTES → aprobar / rechazar con motivo (visible al pro);
  tabs Pendientes/Historial.
- `/admin/resenas`: moderación → ocultar/restaurar con motivo (recalcula promedio).
- `/admin/reportes`: resolver/descartar con nota.
Toda acción admin escribe en AdminActionLog (helper único, sin UI propia).

### 5.12 Seguridad (transversal — ver matriz en §6)
Validación Zod `.strict()` server-side en toda mutación; guards de sesión/rol en la primera línea
de cada action; ownership dentro del `where` de Prisma (anti-IDOR, 404 genérico); DTOs con
`select` explícito (nunca entidades crudas al cliente); rol solo server-side; rate limiting en
memoria; sin secretos en el repo; proxy (antes middleware) solo como UX, nunca como barrera.

## 6. Matriz de autorización (resumen operativo)

Convención: la condición se implementa **en el `where`** de la query. Denegado = 404 genérico si
revelaría existencia, 403 si no.

| Acción | Anónimo | CLIENTE | PROFESIONAL | ADMIN |
|---|---|---|---|---|
| Ver landing/búsqueda/perfil público | ✅ | ✅ | ✅ | ✅ |
| Registrarse (CLIENTE o PROFESIONAL; ADMIN jamás) | ✅ | ❌ | ❌ | ❌ |
| Completar/editar perfil pro | ❌ | ❌ | solo `userId = session` | ✅ (moderación) |
| Solicitar verificación | ❌ | ❌ | solo su perfil; solo sin solicitud abierta o tras RECHAZADO | ❌ |
| Crear solicitud | ❌ | ✅ (`clientId` server-side; pro destino listado) | ❌ | ❌ |
| Ver/listar solicitud | ❌ | solo `clientId = session` | solo `professionalId = su perfil` | ✅ |
| Cancelar solicitud | ❌ | dueño, estado ∈ {ABIERTA, COTIZADA, ACEPTADA} | ❌ | ✅ |
| Cotizar / re-cotizar | ❌ | ❌ | solo destinatario; ABIERTA (o re-envío tras rechazo/vencida) | ❌ |
| Aceptar/rechazar cotización | ❌ | solo dueño; quote ENVIADA no vencida | ❌ | ❌ |
| EN_PROGRESO / FINALIZADA | ❌ | ❌ | solo destinatario con quote ACEPTADA | ❌ |
| Mensajes (leer/escribir) | ❌ | solo participante; no CANCELADA | solo participante; no CANCELADA | solo lectura vía reportes |
| Crear reseña | ❌ | dueño + FINALIZADA + sin reseña previa | ❌ | ❌ |
| Ocultar/restaurar reseña | ❌ | ❌ | ❌ | ✅ |
| Favoritos | ❌ | solo propios | ❌ | ❌ |
| Crear reporte | ❌ | ✅ | ✅ | ❌ |
| Resolver reporte / verificaciones / CRUD categorías / usuarios / métricas | ❌ | ❌ | ❌ | ✅ |
| Suspender/reactivar usuario | ❌ | ❌ | ❌ | ✅ |
| Cambiar rol | ❌ | ❌ | ❌ | ❌ (solo seed/DB) |

## 7. Visibilidad de datos (reglas duras)

- `User.email`, `User.phone`, `passwordHash`: **jamás** públicos ni para la contraparte
  (passwordHash jamás sale de la capa de datos).
- `User.name` del cliente: solo lo ve el profesional destinatario de su solicitud (y admin).
  En reseñas públicas: nombre semianonimizado ("María G.").
- `JobRequest.approxAddress`: solo cliente dueño, profesional destinatario y admin. Nunca en
  listados. No existe campo de dirección en User ni en el perfil profesional (imposible filtrarla).
- `ProfessionalProfile.phone`: público solo si `phoneVisible = true`; si no, no viaja en ningún DTO.
- Estado de verificación: público solo como badge "Verificado" (PENDIENTE/RECHAZADO no se
  distinguen públicamente; el dueño ve su estado real y el motivo de rechazo).
- Cotizaciones y mensajes: solo participantes (+admin). Un pro jamás ve cotizaciones de otros.
- Favoritos, reportes, verificaciones: nunca públicos. El reportado no ve quién lo reportó.
- IDs `cuid()` no enumerables en todas las URLs.

## 8. UX/UI (canónico)

**Concepto**: "El cartel del barrio, bien hecho" — confianza de oficio real. Prohibido: gradiente
violeta/azul, glassmorphism, emojis como iconos, blobs, estética de plantilla AI.

- **Paleta**: primario cobre/terracota `brand-600 #BC4A20` (AA sobre blanco); verde pino
  `trust-600 #166B5C` para verificado/éxito; neutros cálidos stone (`ink-50 #FAFAF8` fondo,
  `ink-800 #292623` texto); funcionales success `#15803D`, danger `#B91C1C`, warning `#B45309`,
  info `#0369A1`. Mapa único enum→{label, colores, icono} para badges de estado (fuente única
  compartida por UI y seed).
- **Tipografía**: Hanken Grotesk variable vía `next/font/google` (self-host automático). Números
  tabulares en precios/ratings.
- **Forma**: radios 8px inputs / 12px cards; sombras suaves de una fuente; bordes `ink-200` para
  jerarquía; targets táctiles ≥44px; foco visible global 2px `brand-600`.
- **Iconos**: lucide-react (mapa fijo por categoría de oficio).
- **Tono**: voseo argentino suave ("Encontrá", "Pedí", "Contá qué necesitás"); errores que dicen
  qué pasó y qué hacer; notas de privacidad visibles con icono candado.
- **Navegación**: header público sticky; dashboards cliente/pro con bottom-nav mobile (56px) y
  sidebar desktop; admin siempre sidebar (drawer mobile); breadcrumbs solo en detalle de
  solicitud y admin.
- **Estados**: loading = skeletons con la silueta real (nunca spinner de página); empty = icono +
  mensaje + acción sugerida siempre; error = bloque con "Reintentar" (+ `error.tsx` global);
  formularios con error inline bajo el campo (`aria-invalid` + `aria-describedby`), foco al
  primer error, submit con spinner y deshabilitado.
- **Componentes base** hechos a mano con Tailwind + clsx (sin Radix): Button (5 variantes),
  Input/Textarea (label siempre visible), Select **nativo** estilizado, Badge/StatusBadge, Card,
  Tabs accesibles (estado en `?tab=`), Dialog/Sheet sobre **`<dialog>` nativo** con `showModal()`,
  Toast (aria-live), Avatar (iniciales determinísticas), Skeleton, EmptyState, Rating
  (display + input radiogroup), FormField.
- **Accesibilidad**: contraste AA verificado en paleta, labels reales, navegación por teclado,
  un H1 por página, `aria-label` en icon-buttons, `prefers-reduced-motion` respetado.
- **Microcopy canónico**: CTAs "Buscar profesionales", "Pedir presupuesto", "Enviar cotización",
  "Aceptar cotización", "Publicar mi perfil", "Dejá tu reseña". Empty states y errores según la
  tabla de microcopy de BRAND.md §12 (se implementan como constantes centralizadas).
- `data-testid` estables en los elementos del flujo core desde el día 1, para anclar los e2e.

## 9. Fuera del MVP (roadmap)

- **Monetización**: comisión por lead, suscripción profesional, perfiles destacados pagos,
  verificación paga, anuncios.
- Zonas/barrios dentro de ciudades; edición de
  solicitudes y cotizaciones; cambio/recuperación de contraseña (requiere email real); subida
  real de imágenes (modelo ya preparado); notificaciones por email reales (Resend/SendGrid vía
  EmailProvider); mapa visual; realtime en mensajería; badge "responde rápido" como filtro;
  revocación de JWT; rate limiting distribuido; OAuth (modelo Account/Session ya preparado);
  combobox con búsqueda para ciudades (Radix) si el catálogo crece; ISR fino en landing.

## 10. Criterios de aceptación end-to-end

| # | Criterio | Cómo se verifica |
|---|---|---|
| 1 | Registro como cliente | e2e 01 (registro con email único por corrida) |
| 2 | Registro + perfil completo de profesional | e2e 02 (registro pro + onboarding 4 pasos + queda listado + admin lo verifica y aparece el badge) |
| 3 | Home busca por categoría y ciudad | e2e 01 (buscador hero → /buscar) |
| 4 | Resultados muestran seed y perfiles reales | e2e 01 (seed) + e2e 02 (perfil recién creado aparece) |
| 5 | Cliente pide presupuesto | e2e 01 |
| 6 | Profesional ve la solicitud y cotiza | e2e 01 |
| 7 | Mensajes entre ambos por solicitud | e2e 01 + integración (solo participantes) |
| 8 | Cliente acepta cotización y reseña al finalizar | e2e 01 + integración (transacciones) |
| 9 | Promedio de reseñas en el perfil | e2e 01 (el promedio cambia tras reseñar) + unit (cálculo) |
| 10 | Admin aprueba/rechaza profesionales y gestiona categorías | e2e 02 |
| 11 | Rutas protegidas por rol | e2e 03 + integración authz |
| 12 | Datos privados no aparecen públicamente | e2e 03 (HTML público sin teléfono oculto/emails/direcciones) + unit DTOs |
| 13 | README explica correr desde cero | revisión manual final |
| 14 | Pasan lint, typecheck y build | secuencia de verificación de cada hito |
| 15 | Seed suficiente para probar sin crear datos a mano | plan de seed (PLAN.md §9) cubre todos los estados |

## 11. Ampliación aprobada (2026-07-09) — prioridad UX, branding y orientación

Reglas incorporadas junto con la aprobación de implementación. **BRAND.md es el documento
canónico** de identidad, tono, tokens, CTAs, estados vacíos, errores y accesibilidad; esta
sección fija lo funcional:

1. **Producto comercial, no demo técnica**: la app debe ser entendible para todas las edades y
   niveles de experiencia digital (jóvenes, adultos mayores, profesionales de oficio no
   técnicos, administradores). Lenguaje simple, sin asumir que el usuario conoce dashboards,
   filtros, marketplaces ni cotizaciones.
2. **Claridad antes que complejidad**: cada pantalla responde "¿dónde estoy, qué puedo hacer,
   cuál es el próximo paso, qué pasa si hago clic?". Subtítulo orientativo en cada página de
   dashboard y formulario.
3. **Orientación constante**: ayudas cortas, estados vacíos útiles (icono + explicación +
   acción), mensajes de éxito que explican el paso siguiente, breadcrumbs donde corresponda,
   CTAs específicos (nunca "Enviar"/"Continuar"/"Aceptar" sin contexto).
4. **Confianza explícita**: badges de verificación, reseñas visibles, notas de privacidad donde
   se piden datos sensibles, sección de confianza y FAQ en la landing, estados de solicitud
   explicados en lenguaje humano además del badge.
5. **Accesibilidad** (BRAND.md §11): labels reales, contraste AA, foco visible, targets ≥44px,
   teclado, errores asociados al campo, jerarquía clara, y **nunca depender solo del color**
   para indicar estado (color + texto + icono).
6. **Cero textos genéricos**: sin lorem ipsum, sin placeholders técnicos visibles, sin errores
   técnicos crudos. Todo microcopy sale de BRAND.md §12 / `lib/constants.ts`.
7. **Verificación UX por hito**: todo hito con UI se revisa contra BRAND.md antes de declararse
   (textos genéricos, botones ambiguos, empty states sin guía, contraste, mobile 390px).
8. **Revisión final de producto** (además de la de seguridad): las 15 preguntas del
   brief (¿una persona mayor entiende cómo buscar?, ¿el pro no técnico entiende cómo completar
   su perfil?, ¿la landing vende?, etc.) con corrección de hallazgos críticos/importantes.
9. **Puertos**: app en desarrollo **3010**; e2e en 3100; DB embebida en 5433 (fallback 55433,
   sin matar procesos ajenos). Datos de la DB embebida dentro del proyecto (`.pgdata/`).
10. **Aislamiento absoluto**: el proyecto vive solo en `C:\Proyectos\oficios-cerca`; nada
    global, sin push ni remotes, chequeo de ruta antes de cada hito (protocolo en PLAN.md §10 bis).
