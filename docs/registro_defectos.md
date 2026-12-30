# Registro de defectos y riesgos técnicos

| ID | Descripción | Severidad | Pasos para reproducir | Esperado | Obtenido | Estado / acción correctiva |
|---|---|---|---|---|---|---|
| DF-001 | Conflicto del puerto 5432 al publicar PostgreSQL de DEV | Media | Con otro servicio ocupando el puerto, ejecutar `bash run.sh dev` | Stack inicia sin colisionar con servicios ajenos | Docker rechazó el binding 127.0.0.1:5432 | **Resuelto:** `compose.dev.yaml` permite `DB_HOST_PORT`; validado con 5433 en la ejecución registrada |
| RT-001 | Auditoría npm informó vulnerabilidades en dependencias de desarrollo | Alta por revisar | Ejecutar `cd backend && npm audit` | Dependencias sin vulnerabilidades conocidas | `npm ci` informó 7 hallazgos de desarrollo (5 moderados, 2 críticos); auditoría solo producción reportó 0, pero el endpoint npm no resolvió para obtener el detalle de desarrollo | **Abierto:** ejecutar `npm audit` con conectividad para identificar paquetes/versiones y actualizar de forma compatible; no aplicar `--force` sin revisar breaking changes |
| RT-002 | Reportes de rendimiento no generados todavía | Media | Correr `bash performance/run.sh load` y `bash performance/run.sh stress` | JTL y HTML con métricas reales | Se generaron escenarios de carga 20×180 s y estrés 20/40/60×60 s; cero errores | **Cerrado:** informes y JTL en `docs/performance/results/`; carga p95 25 ms |
| RT-003 | Workflow de CI no tiene evidencia de una ejecución remota en GitHub | Media | Ejecutar workflow desde GitHub Actions | Run exitoso y enlace a reporte | La consulta remota del 30-12-2026 no encontró workflows ni ejecuciones; se añadió `.github/workflows/ci.yml` en el cambio local | **Pendiente:** subir el workflow, observar el run y corregir cualquier fallo real antes de declarar éxito |

No se inventan defectos funcionales: la lista separa el conflicto operativo
observado de los riesgos que requieren más evidencia.
