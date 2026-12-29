# Informe técnico — IncidentFlow

**Proyecto Integrador de Fin de Curso**  
**Carrera:** Ingeniería de Software — Octavo nivel  
**Asignaturas:** Desarrollo y Operaciones de Software; Verificación y Validación de Software  
**Fecha de consolidación:** 28 de diciembre de 2026  
**Estado:** versión técnica consolidada; resultados pendientes claramente señalados.

## 1. Introducción

IncidentFlow es una aplicación web para centralizar el registro, seguimiento y
resolución de incidencias de soporte. La solución combina interfaz web, API REST,
persistencia relacional, contenedores, automatización de pruebas y monitoreo por
logs y endpoint de salud.

## 2. Descripción del problema

El escenario plantea que TechSolutions administra solicitudes por correo y hojas
de cálculo. Ese mecanismo dificulta consultar estados, responsables, historial y
estadísticas. IncidentFlow organiza esos datos en registros persistentes y ofrece
flujos de consulta y actualización con reglas de negocio.

## 3. Requerimientos

El alcance funcional cubre registro/autenticación, CRUD de incidencias con
restricción de borrado por rol, prioridad y ciclo de estados, responsable,
filtrado, auditoría de cambios e indicadores. Se agregan perfil de usuario,
CRUD administrativo de usuarios con desactivación reversible, y actividad reciente.
La desactivación revoca sesiones sin eliminar sus incidencias ni historial. Los requisitos no funcionales de
disponibilidad, seguridad, portabilidad, mantenimiento, automatización y
monitoreo se verifican parcialmente mediante build, hashes, Docker, tests,
workflow y `/health`. RNF02 se evaluó con JMeter contra el umbral p95 de 2 segundos
en el ambiente local documentado aquí.

## 4. Arquitectura

La arquitectura es un monolito modular de tres servicios Docker Compose:

1. **Frontend:** React + TypeScript, compilado con Vite y servido por Nginx.
2. **API:** Node.js + Express + TypeScript. `Incidencia` encapsula reglas,
   `GestorIncidencias` coordina operaciones y `RepositorioPg` persiste.
3. **Datos:** PostgreSQL 16 con restricciones de integridad, hashes bcrypt y
   tablas de usuarios, incidencias e historial.

El navegador usa Nginx; Nginx deriva `/api/` al servicio API; API accede a DB por
la red privada Compose. El endpoint `/health` verifica conectividad a PostgreSQL.

## 5. Metodología de desarrollo

Se documenta Kanban como método propuesto de consolidación, con backlog y límites
de trabajo. La asignación de tareas se basa en los roles escritos en el README.
No se dispone de evidencia verificable de reuniones ni de un tablero histórico;
el equipo debe completar esos datos con evidencias auténticas.

## 6. Infraestructura y ambientes

`dev`, `test` y `prod` tienen archivos de entorno separados, proyecto Compose,
puertos y volumen independientes. Los secretos se generan localmente por
`setup.sh` y los `.env` se excluyen del repositorio. DEV publica PostgreSQL para
depuración; TEST/PROD no lo publican. PROD es demostración local, no es un
despliegue público endurecido ni ofrece HTTPS.

## 7. Automatización

`setup.sh` verifica herramientas, crea secretos faltantes e instala dependencias.
`run.sh` inicia, detiene, consulta logs y estado del ambiente. `test.sh` compila
frontend/backend y ejecuta tests unitarios y de integración en una PostgreSQL
temporal. `scripts/simular_fallo.sh` detiene DB, observa el fallo, inspecciona logs
y espera la recuperación. Para el conflicto de host observado, DEV permite
`DB_HOST_PORT=5433`.

## 8. CI/CD

`.github/workflows/ci.yml` configura checkout, Node 22, PostgreSQL, instalación,
build/tests, Compose, despliegue aislado a TEST, smoke checks, simulación de fallo,
logs/artifact y apagado. El archivo está configurado, pero no se adjunta una
ejecución remota verificada en esta consolidación. La evidencia debe añadirse
desde la página de Actions después de subir el proyecto.

## 9. Estrategia de V&V

Vitest cubre clases de dominio y gestor; Supertest valida API y PostgreSQL; los
escenarios negativos y límite comprueban reglas; los casos OO prueban estado,
excepciones y repositorio simulado. La matriz [casos_prueba.md](./casos_prueba.md)
relaciona CP con requerimientos y evidencia. [plan_pruebas.md](./plan_pruebas.md)
describe alcance, criterios, riesgos y herramientas.

## 10. Resultados de pruebas

La ejecución final de `bash test.sh` pasó: 17 pruebas unitarias, 17 de integración
y builds backend/frontend. Las pruebas de integración cubren además CRUD de
usuarios, validación de duplicados, revocación de sesiones y preservación de
incidencias/historial al desactivar una cuenta. La cobertura de líneas medida en `Incidencia` y
`GestorIncidencias` fue 100 %; cobertura de ramas total 95.83 %. Las pruebas de
integración verifican registro/hash, login, CRUD/consulta, historial, permisos,
perfil, actividad, filtros y operaciones administrativas.

El build frontend emite advertencias de directivas `use client` de `lucide-react`;
finalizó exitosamente. `npm ci` informó 7 vulnerabilidades en dependencias de
desarrollo (5 moderadas, 2 críticas). El audit de dependencias de producción dio
0 vulnerabilidades; no se pudo obtener el detalle de desarrollo porque el endpoint
de npm no resolvió durante la consulta. No se aplicó una actualización forzada.

### Carga y estrés

Se usó JMeter 5.6.3 nativo, con API y DB en Docker Compose. Entorno de prueba:
macOS, Docker Desktop 29.9.2, arquitectura Docker `aarch64`, 6 CPU lógicas y
8 GiB de memoria; JMeter generó tráfico desde el host a `127.0.0.1:3000`. Las
consultas autenticadas al listado se separaron de la muestra de login para
calcular las métricas de consulta:

| Escenario | VU | Tiempo | Consultas válidas | p95 listado | Promedio listado | Máximo listado | Throughput listado | Errores JMeter |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Carga | 20 | 180 s | 3480 | 25 ms | 12.87 ms | 69 ms | 19.50 req/s | 0 / 3500 |
| Estrés | 20 | 60 s | 1135 | 18 ms | 9.86 ms | 44 ms | 19.38 req/s | 0 / 1155 |
| Estrés | 40 | 60 s | 2239 | 22 ms | 14.74 ms | 1073 ms | 37.99 req/s | 0 / 2279 |
| Estrés | 60 | 60 s | 3294 | 34 ms | 28.74 ms | 2290 ms | 55.94 req/s | 0 / 3354 |

El escenario obligatorio de 20 usuarios cumple el criterio local RNF02 (p95 de
25 ms < 2000 ms, 0 errores). El throughput crece con usuarios; a 60 VU el p95
sigue bajo el umbral, pero hubo un máximo de 2290 ms y subió el promedio frente a
20 VU. Se observa degradación en la cola/extremos, no una falla sostenida. Es una
medición de una sola ejecución en el equipo descrito y no garantiza la misma
respuesta en infraestructura de producción.

Los JTL y reportes HTML completos están en:

- [Carga 20 VU / 180 s](./performance/results/carga-20-usuarios-180s/html/index.html)
- [Estrés 20 VU](./performance/results/estres-20-usuarios/html/index.html)
- [Estrés 40 VU](./performance/results/estres-40-usuarios/html/index.html)
- [Estrés 60 VU](./performance/results/estres-60-usuarios/html/index.html)
- [Smoke test JMeter](./performance/results/smoke/html/index.html)

## 11. Verificación del despliegue

DEV se reconstruyó y arrancó; `http://localhost:8080/` respondió HTTP 200 y
`http://localhost:3000/health` devolvió estado `ok`. PostgreSQL y API quedaron
saludables. Se constató conflicto en host 5432 y se resolvió con host 5433, sin
detener procesos ajenos. TEST se levantó aislado en puertos 8081/3001; web
devolvió HTTP 200 y API/DB quedaron saludables. PROD/demo también levantó
correctamente en 8082/3002 tras usar un puerto alternativo para no ocupar el
puerto 80. Los ambientes temporales se apagaron tras verificarlos; DEV permanece
activo en 8080.

## 12. Problemas encontrados

- Puerto de host PostgreSQL ocupado: resuelto con `DB_HOST_PORT`.
- Alertas de seguridad de dependencias de desarrollo requieren análisis detallado.
- Faltan evidencia de ejecución remota de CI, actas reales y capturas
  actuales de la demostración.

## 13. Conclusiones

La aplicación tiene base funcional y arquitectura reproducible en contenedores,
con responsabilidades separadas, pruebas automatizadas de dominio/API, escenarios
de carga y recuperación. El dashboard y funciones administrativas amplían el
flujo de soporte. El cierre académico requiere aún evidencia remota del CI, una
revisión de alertas de dependencias con conectividad y material real del equipo
(actas/capturas/defensa) que no puede inferirse del código.

## 14. Recomendaciones

1. Conservar los reportes JMeter y, para mayor rigor, repetirlos en un ambiente
   representativo de despliegue.
2. Ejecutar `cd backend && npm audit` con conectividad; evaluar actualizaciones compatibles,
   ejecutar build/tests y documentar el resultado.
3. Hacer push y conservar URL/artifacts de una ejecución exitosa de GitHub Actions.
4. Completar capturas, actas auténticas, integrantes y guion de defensa.
5. No presentar el ambiente local de demostración como producción segura.

## 15. Referencias de ejecución

- [README del proyecto](../README.md)
- [Plan de pruebas](./plan_pruebas.md)
- [Matriz de casos](./casos_prueba.md)
- [Registro de defectos](./registro_defectos.md)
- [Organización ágil y backlog](./organizacion_agil.md)
- [Escenario JMeter](../performance/listado.jmx)
