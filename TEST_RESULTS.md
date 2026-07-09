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
