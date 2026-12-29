# Resultado de validación local

**Fecha:** 28-12-2026  
**Código:** versión con CRUD de usuarios, perfil y actividad reciente.

## Automatización

| Comprobación | Resultado |
|---|---|
| `cd backend && npm run build` | Pasó |
| `cd backend && npm test` | 17/17; cobertura de líneas de lógica de negocio 100 % |
| `cd frontend && npm run build` | Pasó; Vite advirtió sobre directivas `use client` ignoradas de `lucide-react` |
| `bash test.sh` | Pasó: 17 unitarias + 17 integración |
| `docker compose ... config --quiet` | Pasó |
| Frontend DEV | HTTP 200 en `http://localhost:8080/` |
| API `/health` | HTTP 200, `{"estado":"ok"}` |
| Contenedores | DB y API saludables; web ejecutándose |
| Ambiente TEST | Web HTTP 200 en 8081; API `/health` ok en 3001; servicios saludables |
| Ambiente PROD/demo | Web HTTP 200 en 8082; API `/health` ok en 3002; servicios saludables |
| Recuperación controlada DEV y TEST | Al detener DB: `/health` 503; tras iniciarla: `/health` 200 |
| JMeter smoke | 8 solicitudes, 0 errores |

## Rendimiento

| Escenario | VU / duración | Solicitudes totales | Errores | p95 listado | Throughput listado |
|---|---|---:|---:|---:|---:|
| Carga | 20 / 180 s | 3500 | 0 | 25 ms | 19.50 req/s |
| Estrés | 20 / 60 s | 1155 | 0 | 18 ms | 19.38 req/s |
| Estrés | 40 / 60 s | 2279 | 0 | 22 ms | 37.99 req/s |
| Estrés | 60 / 60 s | 3354 | 0 | 34 ms | 55.94 req/s |

El escenario de carga cumple en este equipo el criterio p95 < 2000 ms. El escenario
de 60 VU alcanzó 2290 ms de máximo aunque mantuvo p95 en 34 ms y no registró
errores; se interpreta como degradación puntual de cola, no una falla sostenida.
Consultar [el análisis y entorno](./informe_tecnico.md#10-resultados-de-pruebas)
y los reportes HTML enlazados en esa sección.

## Pendiente externo

No se declara completado el run remoto de GitHub Actions: hace falta publicar el
código en su repositorio, ejecutar el workflow y conservar el URL/artifact. La
auditoría de producción informó 0 vulnerabilidades; el detalle de las alertas de
desarrollo requiere conectividad al registro npm.
