# Organización ágil y backlog

## Método

Se propone **Kanban** para el equipo pequeño y el trabajo con entregables de
software, pruebas y evidencia que pueden avanzar en paralelo. Se limita el trabajo
en curso para que las tareas sin evidencia no se marquen como terminadas. Esta es
la organización sugerida para consolidar el proyecto; no constituye prueba de que
se hayan celebrado reuniones o seguido un tablero histórico.

## Roles del equipo

| Integrante | Rol | Responsabilidades principales |
|---|---|---|
| Emily Anahi Zurita Rivera | Líder de Frontend y UI/UX | Interfaz React/TypeScript/Vite, diseño responsivo, usabilidad y capturas |
| Vicente Alejandro Rivadeneira Piñas | Líder de Backend, API y Seguridad | API REST, dominio OO, PostgreSQL, bcrypt/JWT revocable y RBAC |
| Danny Gabriel Allauca Guaranga | Ingeniero DevOps y Rendimiento | Docker Compose, scripts Bash, CI/CD GitHub Actions y pruebas JMeter |
| Mateo Alexander Arevalo Llangari | Líder de QA y Documentación | Plan V&V, matriz de 52 casos, pruebas automatizadas, defectos e informe técnico |

## Backlog

| ID | Prioridad | Tarea | Responsable de referencia | Estado verificable |
|---|---|---|---|---|
| B01 | Alta | Implementar dominio, reglas e historial | API / QA | Hecho en código; unit tests disponibles |
| B02 | Alta | Implementar API REST y persistencia PostgreSQL | API | Hecho en código |
| B03 | Alta | Implementar login, registro, roles y salida | API | Hecho; pruebas de integración |
| B04 | Alta | Entregar dashboard, filtros y ciclo de incidencias | Frontend | Hecho en código |
| B05 | Alta | Contenerizar web, API y DB | DevOps | Hecho; dev, test y prod verificados |
| B06 | Alta | Ejecutar suite unitaria e integración en CI | QA / DevOps | Hecho; 5 jobs en verde en GitHub Actions |
| B07 | Alta | Agregar administración, perfil y actividad reciente | API / Frontend | Hecho; CP-I06 a CP-I09 |
| B08 | Alta | Formalizar plan y matriz mínima de 25 casos | QA | Documentado en `plan_pruebas.md` y `casos_prueba.md` |
| B09 | Alta | Ejecutar 20 VU × 3 min y estrés 20/40/60 | DevOps / QA | Hecho; reportes en `docs/performance/results/` |
| B10 | Media | Revisar alertas de dependencias con detalle | API | Hecho; `vitest` 4.1.12 y 0 alertas |
| B11 | Media | Capturar evidencia visual actualizada | Frontend | Hecho; 7 capturas en `docs/capturas/` |
| B12 | Media | Completar informe técnico y guion de defensa | Todo el equipo | Informe de 20 páginas y `guion_defensa.md`; falta el ensayo |
| B13 | Alta | Corregir DF-006, DF-007 y DF-008 con pruebas de regresión | API / QA | Hecho; CP-U09, CP-U10, CP-I10 y CP-N07 a CP-N09 |
| B14 | Media | Validar escenarios por rol y hallar el punto de degradación | QA / DevOps | Hecho; `docs/evidencias/escenarios_usuario.txt` y `degradacion.txt` |

## Seguimiento

Registrar por cada sesión la fecha, asistentes, decisiones, bloqueos y evidencia
real (enlace/captura). No se fabrican actas retrospectivas. Usar columnas
**Pendiente → En curso → En revisión → Hecho** y considerar “Hecho” solo cuando
exista resultado verificable asociado.
