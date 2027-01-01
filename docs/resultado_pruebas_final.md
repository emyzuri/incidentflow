# Resultado de validación local

**Fecha de última verificación:** 01-01-2027  
**Versión:** build con menú/CRUD administrativo de usuarios, perfil, actividad reciente, correcciones visuales DF-002/DF-003, `.gitattributes` LF y workflow CI/CD completo.

## Verificación tras corregir DF-006 a DF-009 (01-01-2027)

Ejecutada en Linux con Node.js 22 y PostgreSQL 16, sin Docker.

| Comprobación | Resultado |
|---|---|
| Compilación de backend y frontend | Pasó |
| Pruebas unitarias | 21/21; 100 % de sentencias, ramas, funciones y líneas en `incidencia.ts` y `gestor.ts` |
| Pruebas de integración API + DB | 20/20 |
| Escenarios por rol en Chromium 159 | 11/11 pasos |
| Interfaz en Chromium 159 | 10/10 comprobaciones |
| Punto de degradación con 1000 incidencias | p95 de 12 ms (150 usuarios), 179 ms (200) y 2466 ms (400); 0 errores |

Las secciones siguientes conservan los resultados anteriores a esta corrección.

## Automatización local (30-12-2026)

| Comprobación | Resultado |
|---|---|
| Verificación de saltos de línea LF en archivos de proyecto | Pasó (0 CRLF en código/scripts/docs) |
| Validación de sintaxis Bash (`bash -n`) en 5 scripts | Pasó |
| Validación YAML de `.github/workflows/ci.yml`, plantillas e `compose*.yaml` | Pasó |
| `cd backend && npm run build` | Pasó (`tsc` sin errores) |
| `cd backend && npm test` | Pasó: 17/17 pruebas unitarias (100 % líneas y funciones, 98,5 % sentencias, 95,34 % ramas en `incidencia.ts` y `gestor.ts`) |
| `cd backend && npm run test:int` (PostgreSQL temporal local) | Pasó: 17/17 pruebas de integración API + DB |
| `cd frontend && npm run build` | Pasó tras corregir DF-002 y DF-003 (advertencia informativa `use client` de `lucide-react`) |
| Capturas reales en Chromium headless (2× Retina) | 7 capturas actualizadas en `docs/capturas/`, incluyendo **Administración de usuarios** |

### Cobertura V8 de dominio (30-12-2026)

| Archivo | % Stmts | % Branch | % Funcs | % Lines | Líneas con rama no cubierta |
|---|---:|---:|---:|---:|---|
| `gestor.ts` | 100 | 100 | 100 | 100 | — |
| `incidencia.ts` | 97.72 | 93.54 | 100 | 100 | 56, 74 |
| **Total dominio** | **98.5** | **95.34** | **100** | **100** | — |

## Validación previa de contenedores (28-12-2026)

| Comprobación | Resultado |
|---|---|
| `docker compose ... config --quiet` | Pasó |
| Frontend DEV (`http://localhost:8080/`) | HTTP 200 |
| API `/health` (`http://localhost:3000/health`) | HTTP 200, `{"estado":"ok"}` |
| Ambiente TEST (8081 / 3001) | Web HTTP 200; API `/health` ok; servicios saludables |
| Ambiente PROD/demo (8082 / 3002) | Web HTTP 200; API `/health` ok; servicios saludables |
| Recuperación controlada DEV y TEST | DB detenida: `/health` 503; DB iniciada: `/health` 200 |
| JMeter smoke | 8 solicitudes, 0 errores |

## Rendimiento JMeter 5.6.3 (28-12-2026)

| Escenario | VU / duración | Consultas válidas | Errores totales | p95 listado | Promedio listado | Throughput listado |
|---|---|---:|---:|---:|---:|---:|
| Carga | 20 / 180 s | 3480 | 0 / 3500 | 25 ms | 12.87 ms | 19.71 req/s |
| Estrés | 20 / 60 s | 1135 | 0 / 1155 | 18 ms | 9.86 ms | 19.77 req/s |
| Estrés | 40 / 60 s | 2239 | 0 / 2279 | 22 ms | 14.74 ms | 38.75 req/s |
| Estrés | 60 / 60 s | 3294 | 0 / 3354 | 34 ms | 28.74 ms | 57.01 req/s |

*(Nota: los valores exactos de throughput corresponden a `statistics.json` de los reportes HTML generados por Apache JMeter 5.6.3 en `docs/performance/results/`.)*

El escenario obligatorio de carga cumple en este equipo el criterio RNF02 (p95 = 25 ms < 2000 ms, 0 errores). A 60 VU se registró un pico máximo puntual de 2290 ms manteniendo p95 en 34 ms y 0 errores.

## Verificación de cierre (30-12-2026)

| Comprobación | Resultado |
|---|---|
| Pipeline remoto, commit `0338ee8` | [5 jobs en verde](https://github.com/emyzuri/incidentflow/actions/runs/52867091984), 2 min 33 s |
| DEV, TEST y PROD activos a la vez | Web, `/health` e inicio de sesión: HTTP 200 en los tres |
| Caída y recuperación de la base en DEV | `/health`: 200 → 503 → 200 |
| Navegadores (Chromium 148, Firefox 150, WebKit 26.4) | 30/30 comprobaciones |
| JMeter con 1000 incidencias, 20 VU × 60 s, en TEST | 1126 consultas, 0 errores, p95 33 ms, 19,59 req/s |
| `npm audit` de producción | 0 vulnerabilidades en backend y frontend |

Las salidas originales están en [evidencias](./evidencias).

La cobertura corresponde a `vitest` 4.1.12, que cuenta sentencias y ramas con más detalle que la versión 3 usada antes.
