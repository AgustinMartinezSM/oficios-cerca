# OficiosCerca

[![CI](https://github.com/AgustinMartinezSM/oficios-cerca/actions/workflows/ci.yml/badge.svg)](https://github.com/AgustinMartinezSM/oficios-cerca/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/Licencia-MIT-BC4A20)](LICENSE)

**¿Quién te lo arregla?** Contás una vez qué se rompió, tres profesionales de tu ciudad te pasan su
precio y elegís comparando. Cada electricista, plomero o pintor tiene su propio cartel pintado, que
también puede imprimir con un código QR y colgar en el barrio.

### [Probar la demo →](https://oficios-cerca.vercel.app)

Se entra con un toque, sin crear una cuenta, como cliente, profesional o dueño del sitio. La gente y
los precios son inventados, y los datos se renuevan solos.

*A marketplace for local trades in Argentina: describe the job once, compare up to three quotes, and
follow the work through to the review. The demo needs no sign-up.*

<p align="center">
  <img src="docs/capturas/01-portada.png" alt="Portada con el buscador y el cartel de un electricista sobre un portón verde" width="820">
</p>

## Qué resuelve

Contratar un oficio suele depender del boca a boca: no sabés a quién llamar, si va a aparecer ni
cuánto debería costar.

- **El cliente** escribe el pedido una sola vez, lo manda a hasta tres profesionales y ve los precios
  lado a lado. Al elegir uno, los demás se enteran solos.
- **El profesional** ve primero lo que le toca responder. Su cartel se arma con su nombre, su oficio y
  una frase, y lo ve pintarse mientras escribe.
- **El dueño** abre el día con lo que hay que resolver: a quién verificar, qué reportes atender y qué
  clientes siguen sin respuesta.

| Comparar presupuestos | Perfil del profesional | Hoja para imprimir |
|---|---|---|
| <img src="docs/capturas/02-comparar.png" alt="Tres presupuestos del mismo pedido, cada uno debajo del cartel del profesional" width="250"> | <img src="docs/capturas/03-perfil.png" alt="Perfil público con el cartel grande, el puntaje y las zonas de trabajo" width="250"> | <img src="docs/capturas/04-hoja-qr.png" alt="Hoja con el cartel, un código QR y el texto Escaneá y pedime precio" width="250"> |

| Panel del profesional | Panel del dueño |
|---|---|
| <img src="docs/capturas/05-profesional.png" alt="Panel del profesional con los pedidos que esperan su respuesta" width="400"> | <img src="docs/capturas/06-dueno.png" alt="Panel del dueño con verificaciones y reportes para resolver" width="400"> |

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

Las que más impactan en el código:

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

**Una precarga no puede cambiar quién sos.** Next pide páginas por adelantado y Auth.js renovaba la
cookie de sesión en cada respuesta: si cerrabas sesión con una precarga en camino, al llegar te la
volvía a abrir. La sesión ahora se renueva solo al abrir una página entera (`src/proxy.ts`), y un
recorrido automático reproduce el caso.

**Los carteles son datos, no imágenes.** Cada uno es un SVG que arma `src/lib/cartel.ts` con el
nombre, el oficio y la dirección web del profesional: no pesan, se imprimen nítidos y no hay que
pedirle una foto a nadie.

**La demo se renueva sola.** La base guarda una copia de los datos de
ejemplo en otro esquema. Al entrar, si pasaron 45 minutos sin ingresos, vuelve a esa copia en una
transacción y corre las fechas, para que un pedido de ayer siga siendo de ayer (`prisma/demo.ts`). Una
tarea diaria hace lo mismo si nadie entró.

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

El resto de los usuarios de ejemplo usa `Seed1234!`. Los datos incluyen 32 profesionales en 10
ciudades argentinas, con solicitudes en todos los estados posibles, cotizaciones, mensajes y
reseñas — alcanza para recorrer la aplicación entera sin cargar nada a mano.

### Verificación

```bash
npm run lint
npm run typecheck
npm run test        # 222 tests: unitarios + integración contra PostgreSQL real
npm run build
npm run e2e         # recorridos en un navegador, sobre lo recién compilado
```

Los tests de integración necesitan la base corriendo (`npm run db:start`); se ejecutan contra una
base `oficios_test` separada que se recrea en cada corrida. Los recorridos usan `oficios_e2e`; la primera vez hace falta
`npx playwright install chromium`.

### Publicar una demo propia

Con `DEMO_MODE=1` se entra sin contraseña y no se crean cuentas con datos reales.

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

**222 tests** y ocho recorridos en el navegador, que corren en cada cambio:

- **Unitarios**: lógica pura. Estados del pedido, puntuaciones, orden de la búsqueda, carteles,
  validadores y las reglas de privacidad de los DTOs.
- **Integración**: las acciones reales contra PostgreSQL. Cubren sobre todo autorización: que un
  profesional no lea el pedido de otro, que un tercero no entre en una conversación ajena, que aceptar
  dos veces no rompa el estado.
- **Recorridos** (`e2e/`, Playwright): un pedido a tres profesionales de principio a fin, en celular y
  computadora; el alta de un profesional hasta aparecer en la búsqueda; permisos por rol, cierre de
  sesión, verificación y hoja con QR.

## Qué falta

- Suspender cuentas y editar oficios desde el panel del dueño.
- Avisos por email: hoy se escriben en la consola, detrás de una interfaz lista para conectar un servicio.
- Recuperar la contraseña.
- Fotos de trabajos: las del perfil son ilustraciones de ejemplo.
- El límite de intentos vive en memoria, así que con varios servidores cada uno cuenta por separado.

## Sobre el desarrollo

Proyecto personal. Antes de programar definí qué tenía que hacer y cómo; esa especificación, el plan y
la bitácora están en [docs/historial](docs/historial/README.md). La identidad y los criterios de texto
están en [BRAND.md](BRAND.md), y las convenciones del código en [CONTRIBUTING.md](CONTRIBUTING.md).

Usé asistencia de IA a lo largo del desarrollo: para implementar, para buscar errores y huecos de
seguridad, y para contrastar decisiones técnicas antes de tomarlas.

## Licencia

[MIT](LICENSE).
