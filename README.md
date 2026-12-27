# OficiosCerca

[![CI](https://github.com/AgustinMartinezSM/oficios-cerca/actions/workflows/ci.yml/badge.svg)](https://github.com/AgustinMartinezSM/oficios-cerca/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/Licencia-MIT-BC4A20)](LICENSE)

**Marketplace local para encontrar profesionales de oficios** — electricistas, plomeros, gasistas,
albañiles, pintores y más — buscando por oficio y ciudad. El cliente pide presupuesto gratis, el
profesional cotiza, lo charlan por mensajes y el trabajo avanza con estados claros hasta la reseña.

> **Estado: MVP en desarrollo activo — 9 de 11 hitos completados.**
> El flujo principal funciona de punta a punta (buscar → pedir presupuesto a hasta tres → comparar →
> aceptar → ejecutar → reseñar), y el equipo verifica profesionales y modera reportes desde su panel.
> Faltan: gestión de usuarios y categorías, y tests end-to-end. Ver [Estado y hoja de ruta](#estado-y-hoja-de-ruta).

<p align="center">
  <img src="docs/capturas/01-landing.png" alt="Landing de OficiosCerca con el buscador por oficio y ciudad" width="820">
</p>

---

## Por qué existe

Contratar un oficio suele depender del boca a boca: no sabés a quién llamar, ni si va a aparecer,
ni cuánto debería costar. OficiosCerca ordena ese proceso en un flujo con estados visibles, donde
el cliente compara presupuestos reales antes de decidir y el profesional recibe pedidos concretos
de su zona sin pagar por adelantado.

El proyecto está pensado como **producto**, no como demo técnica: el lenguaje es cercano (voseo
argentino), cada pantalla explica qué hacer a continuación, y las decisiones de privacidad están
en el diseño, no en la letra chica.

## Capturas

| Búsqueda con filtros | Perfil profesional | Panel del cliente |
|---|---|---|
| <img src="docs/capturas/02-busqueda.png" alt="Resultados de búsqueda con filtros, badges de verificación y puntuación" width="260"> | <img src="docs/capturas/03-perfil-profesional.png" alt="Perfil público de un profesional con badges, oficios y zonas" width="180"> | <img src="docs/capturas/04-dashboard-cliente.png" alt="Panel del cliente con reseñas pendientes y últimas solicitudes" width="180"> |

| Cotización recibida | Mensajería por solicitud | Panel del profesional |
|---|---|---|
| <img src="docs/capturas/05-cotizacion.png" alt="Cotización con precio, disponibilidad y botones de aceptar o rechazar" width="180"> | <img src="docs/capturas/06-mensajes.png" alt="Hilo de mensajes entre cliente y profesional" width="180"> | <img src="docs/capturas/07-dashboard-profesional.png" alt="Panel del profesional con métricas y solicitudes recibidas" width="260"> |

## Stack

Next.js 16 (App Router, Server Actions) · TypeScript estricto · Tailwind CSS v4 · Prisma 6 +
PostgreSQL · Auth.js v5 (credenciales + JWT) · Zod · Vitest · Playwright

**Sin dependencias externas para correrlo**: la base de datos es un PostgreSQL real embebido que se
instala vía npm (no hace falta Docker), los emails se escriben en la consola detrás de una interfaz
`EmailProvider`, y la geolocalización usa un catálogo de ciudades con coordenadas fijas detrás de
`MapProvider`. Cero API keys.

## Modelo de datos

19 tablas en [`prisma/schema.prisma`](prisma/schema.prisma) (dos de ellas, `Account` y `Session`,
las espera Auth.js y quedan vacías con la estrategia de sesión actual, pero evitan una migración si
mañana se agrega inicio de sesión con Google). Las relaciones centrales:

```mermaid
erDiagram
    User ||--o| ProfessionalProfile : "es"
    User ||--o{ JobRequest : "pide"
    User ||--o{ Review : "escribe"
    User ||--o{ Favorite : "guarda"
    ProfessionalProfile }o--o{ Category : "ofrece"
    ProfessionalProfile }o--o{ City : "atiende"
    ProfessionalProfile ||--o{ PortfolioItem : "muestra"
    ProfessionalProfile ||--o{ VerificationRequest : "solicita"
    JobRequest }o--|| ProfessionalProfile : "dirigida a"
    JobRequest }o--|| Category : "de"
    JobRequest }o--|| City : "en"
    JobRequest ||--o| Quote : "recibe"
    JobRequest ||--o| Conversation : "tiene"
    JobRequest ||--o| Review : "genera"
    Conversation ||--o{ Message : "contiene"
```

Cuatro decisiones del modelo que vale la pena mirar: la cotización tiene una restricción de unicidad
por `(solicitud, profesional)` — re-cotizar actualiza esa fila, no crea otra; la reseña tiene
unicidad por solicitud, así que "una reseña por trabajo" es una garantía de la base y no solo del
código; y la dirección aproximada existe únicamente en `JobRequest`, lo que hace estructuralmente
imposible filtrarla desde un perfil público. Por último, pedirle lo mismo a varios profesionales
crea una solicitud por cada uno, unidas por `groupId`: el cliente las compara juntas, pero cada
profesional sigue viendo solo la suya, con las mismas reglas de acceso que un pedido individual.

## Decisiones técnicas

Las decisiones y sus alternativas descartadas están documentadas en [SPEC.md](SPEC.md) (funcional),
[PLAN.md](PLAN.md) (técnico) y [BRAND.md](BRAND.md) (identidad y microcopy). Un resumen de las que
más impactan en el código:

**La autorización vive en la consulta, no en un `if`.** Cada acción de servidor sigue el mismo
pipeline: validar con Zod en modo estricto → verificar sesión y rol → **filtrar por propietario
dentro del `where` de Prisma**. Una solicitud ajena no devuelve "prohibido", devuelve "no existe",
así el sistema no confirma qué recursos existen. Los identificadores son `cuid()`, no enteros
correlativos.

**La privacidad es una capa con tests propios.** Ningún componente recibe entidades de Prisma: todo
pasa por mappers puros en `src/lib/dto.ts` que deciden qué sale. El teléfono de un profesional solo
viaja si él lo autorizó; la dirección aproximada del cliente existe únicamente en la solicitud y solo
la ve el profesional elegido. Hay tests que fallan si un DTO empieza a filtrar un email.

**El flujo no tiene callejones sin salida.** Las transiciones de estado de una solicitud están en
una tabla explícita (`src/lib/job-request-status.ts`) con una matriz de tests que recorre *todas*
las combinaciones inválidas, no solo las válidas. Si el cliente rechaza un presupuesto o este vence,
la solicitud vuelve a estar abierta y el profesional puede cotizar de nuevo sobre la misma fila.

**Las operaciones multi-tabla son transaccionales e idempotentes.** Aceptar una cotización mueve dos
tablas dentro de una transacción, con la condición de estado en el `updateMany`: dos clics seguidos
no corrompen nada, el segundo devuelve un error claro.

**PostgreSQL embebido para desarrollo.** El entorno objetivo no tenía Docker, así que la base corre
vía el paquete `embedded-postgres` con su directorio de datos dentro del proyecto. Un detalle que
costó encontrar: en Windows `initdb` hereda el locale del sistema y crea el cluster en WIN1252, lo
que rompe cualquier texto con acentos o emoji — el script fuerza `--encoding=UTF8 --locale=C`.

## Cómo correrlo

Requisitos: Node.js 20 o superior (probado en 24) y npm. **No hace falta Docker ni ninguna cuenta
de servicio.**

```bash
cp .env.example .env      # generá un AUTH_SECRET propio si querés
npm install
npm run db:start          # arranca PostgreSQL embebido; dejá esta terminal abierta
```

En otra terminal:

```bash
npm run db:migrate        # crea el esquema
npm run db:seed           # carga datos de ejemplo
npm run dev               # http://localhost:3010
```

¿Tenés Docker y lo preferís? Reemplazá `npm run db:start` por `docker compose up -d`: la
`DATABASE_URL` es la misma.

### Credenciales de prueba

Las crea el seed y **son solo para desarrollo local** (el seed se niega a ejecutarse con
`NODE_ENV=production`):

| Rol | Email | Contraseña |
|---|---|---|
| Cliente | `cliente@oficios.local` | `Cliente123!` |
| Profesional | `profesional@oficios.local` | `Pro12345!` |
| Admin | `admin@oficios.local` | `Admin123!` |

El resto de los usuarios de ejemplo usa `Seed1234!`. Los datos incluyen 24 profesionales en 10
ciudades argentinas, con solicitudes en todos los estados posibles, cotizaciones, mensajes y
reseñas — alcanza para recorrer la aplicación entera sin cargar nada a mano.

### Verificación

```bash
npm run lint
npm run typecheck
npm run test        # 221 tests: unitarios + integración contra PostgreSQL real
npm run build
```

Los tests de integración necesitan la base corriendo (`npm run db:start`); se ejecutan contra una
base `oficios_test` separada que se recrea en cada corrida.

### Demo en línea

Con `DEMO_MODE=1` se entra sin contraseña, como cliente, profesional o dueño, y no se crean cuentas
con datos reales. La base guarda una copia de los datos de ejemplo y vuelve a ella cuando pasan 45
minutos sin ingresos; las fechas se corren para que un pedido de ayer siga siendo de ayer.

`npm run vercel-build` deja la base lista antes de compilar. **Borra lo que haya en ella**, así que
la demo necesita una base propia. Variables: `DATABASE_URL`, `AUTH_SECRET` y `DEMO_MODE`.

### Puertos

| Qué | Puerto |
|---|---|
| Aplicación (desarrollo) | 3010 |
| PostgreSQL embebido | 5433 |

Si el 5433 está ocupado en tu máquina, el script no mata nada: arrancá en otro puerto y actualizá
`DATABASE_URL` en tu `.env` para que apunte ahí.

```bash
# macOS / Linux / Git Bash
DB_PORT=55433 npm run db:start

# PowerShell
$env:DB_PORT=55433; npm run db:start
```

## Cómo está organizado

```
src/
├── app/            Rutas del App Router: solo páginas y layouts
│   ├── (public)/   Landing, búsqueda, perfiles públicos
│   ├── (auth)/     Login y registro
│   ├── cliente/    Panel del cliente (guard de rol)
│   ├── pro/        Panel del profesional (guard de rol)
│   └── admin/      Panel de administración (guard de rol)
├── components/     ui/ (primitivas) · feature/ (dominio) · layout/
├── server/         Código exclusivo de servidor
│   ├── actions/    Server Actions: toda mutación pasa por acá
│   ├── data/       Consultas Prisma con select explícito
│   └── auth/       Configuración de Auth.js y guards
├── lib/            Lógica pura y testeable (sin Prisma ni Next)
├── validators/     Esquemas Zod
└── providers/      Abstracciones: MapProvider, EmailProvider
```

Dos reglas que sostienen la arquitectura y están forzadas por ESLint: `src/lib/` no puede importar
Prisma ni `next/*` (por eso es testeable sin infraestructura), y los componentes no pueden importar
la capa de datos (por eso los datos siempre pasan por un DTO).

## Testing

**221 tests** en dos niveles:

- **Unitarios** — lógica pura: máquina de estados, cálculo de puntuaciones, orden de resultados de
  búsqueda, distancia entre ciudades, validadores y las reglas de privacidad de los DTOs.
- **Integración** — las acciones reales contra PostgreSQL, con la base recreada por corrida. Cubren
  sobre todo autorización: que un profesional no lea la solicitud de otro, que un cliente no cotice,
  que un tercero no entre en una conversación ajena, que aceptar dos veces no rompa el estado.

Los tests end-to-end con Playwright están pendientes (hito 11); Playwright ya está instalado y se
usa hoy para generar las capturas de este README (`node scripts/capturas.mjs`).

## Estado y hoja de ruta

| # | Hito | Estado |
|---|---|---|
| 1 | Configuración del proyecto | ✅ |
| 2 | Modelo de datos, migraciones y datos de ejemplo | ✅ |
| 3 | Landing, búsqueda y perfil público | ✅ |
| 4 | Autenticación y roles | ✅ |
| 5 | Alta y perfil del profesional | ✅ |
| 6 | Solicitudes y cotizaciones | ✅ |
| 7 | Paneles de cliente y profesional | ✅ |
| 8 | Mensajería | ✅ |
| 9 | Reseñas | ✅ |
| 10 | Panel de administración | ⏳ hoy, verificaciones, reportes y reseñas; faltan usuarios y categorías |
| 11 | Tests end-to-end y auditoría de seguridad | ⏳ |

Fuera del alcance de este MVP, anotado como posible evolución: pagos y monetización, zonas dentro de una ciudad, subida real de imágenes,
notificaciones por email de verdad y mensajería en tiempo real.

## Sobre el desarrollo

Proyecto personal. Antes de escribir la primera línea de código definí la especificación funcional
([SPEC.md](SPEC.md)), el plan técnico ([PLAN.md](PLAN.md)) y la guía de marca ([BRAND.md](BRAND.md)),
que funcionaron como contrato durante toda la implementación: el alcance, los criterios de aceptación
y las decisiones de producto salen de ahí.

Usé asistencia de IA a lo largo del desarrollo — para implementar, para revisar el código en busca
de errores y huecos de seguridad, y para contrastar decisiones técnicas antes de tomarlas. El
trabajo se organizó en hitos, y ninguno se dio por cerrado sin lint, typecheck, tests y build en
verde más una verificación manual del flujo en el navegador; la evidencia de cada uno queda
registrada en [TEST_RESULTS.md](TEST_RESULTS.md).

## Licencia

[MIT](LICENSE).
