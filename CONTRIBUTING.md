# Cómo contribuir a OficiosCerca

Estas son las convenciones que sigue el proyecto. Conviene leerlas antes de tocar código: varias
están forzadas por ESLint o por los tests, así que saltearlas rompe la verificación.
Next.js 16 App Router + TypeScript estricto + Tailwind v4 + Prisma 6 + PostgreSQL + Auth.js v5.

## Cómo levantar el entorno

Las instrucciones completas (Docker, credenciales de prueba, puertos alternativos) están en
[README.md → Cómo correrlo](README.md#cómo-correrlo). El camino corto:

```bash
npm install
npm run db:start          # PostgreSQL embebido; dejá esta terminal abierta
npm run db:migrate
npm run dev               # http://localhost:3010
```

## Documentos canónicos
- `SPEC.md` — especificación funcional y criterios de aceptación.
- `PLAN.md` — plan técnico, versiones fijadas y los 11 hitos.
- `BRAND.md` — identidad, tono, tokens de diseño y microcopy. **Si el código lo contradice, el código está mal.**
- `PROGRESS.md` y `TEST_RESULTS.md` — se actualizan (solo agregando) al cerrar cada hito.

## Reglas técnicas
- **Versiones fijadas exactas** (ver PLAN.md §1). No actualizar sin correr la suite completa.
- **Tailwind v4**: los tokens van solo en `globals.css` con `@theme`. No existe `tailwind.config` en este repo.
- **`src/lib/` es puro**: prohibido importar Prisma o `next/*` ahí. De eso depende que los tests unitarios corran sin infraestructura (forzado por ESLint).
- **Toda mutación es una Server Action** con este pipeline, sin excepciones:
  Zod `.strict()` → guard (`requireRole` / `requireProProfile` de `src/server/auth/guards.ts`) →
  propiedad dentro del `where` de Prisma → transacción si toca varias tablas → `revalidatePath`.
- **DTOs en `src/lib/dto.ts`** (puros): convierten `Decimal` a `number` siempre; jamás exponen
  email, teléfono oculto, dirección aproximada ni hashes de contraseña.
- **`lib/constants.ts`** es el único mapa enum → {etiqueta, color, icono} y microcopy compartido.
- Lint con `eslint .` (configuración plana), nunca `next lint`. Usar siempre el `prisma` local.

## UX (detalle en BRAND.md)
- Español rioplatense con voseo suave, CTAs específicos (nunca "Enviar" o "Aceptar" a secas),
  subtítulo orientativo por página, estados vacíos con acción, errores que dicen qué hacer.
- Mobile-first (referencia 390 px), contraste AA, y el estado nunca depende solo del color:
  siempre color + texto + icono.
- Sin texto de relleno, sin placeholders técnicos visibles al usuario final.

## Cerrar un hito
```bash
npm run lint && npm run typecheck && npm run test && npm run build
```
Más una verificación manual del flujo en el navegador (mobile 390 px). Las bases de datos de test
derivan de `DATABASE_URL` y se comprueba que el nombre contenga `_test` antes de recrearlas.
No declarar un hito terminado sin evidencia: registrarla en `TEST_RESULTS.md`.
