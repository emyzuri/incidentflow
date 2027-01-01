# Informe técnico — IncidentFlow

**Proyecto Integrador de Fin de Curso**  
**Institución:** Escuela Superior Politécnica de Chimborazo (ESPOCH)  
**Carrera:** Ingeniería de Software — Octavo nivel  
**Asignaturas:** Desarrollo y Operaciones de Software; Verificación y Validación de Software  
**Fecha de consolidación:** 1 de enero de 2027  
**Versión entregable PDF:** [`docs/informe_tecnico.pdf`](./informe_tecnico.pdf) (20 páginas formateadas con diagramas SVG, tablas completas y 7 capturas reales de la aplicación)

## Equipo y roles

| Integrante | Rol | Responsabilidades principales |
|---|---|---|
| Emily Anahi Zurita Rivera | Líder de Frontend y UI/UX | Interfaz React/TypeScript/Vite, diseño responsivo, usabilidad y evidencias visuales |
| Vicente Alejandro Rivadeneira Piñas | Líder de Backend, API y Seguridad | API REST Node.js/Express, modelo OO, PostgreSQL, autenticación JWT revocable y RBAC |
| Danny Gabriel Allauca Guaranga | Ingeniero DevOps y Rendimiento | Docker Compose (`dev`/`test`/`prod`), scripts Bash, CI/CD GitHub Actions y pruebas JMeter |
| Mateo Alexander Arevalo Llangari | Líder de QA y Documentación | Plan V&V, matriz de 52 casos, Vitest/Supertest, registro de defectos e informe técnico |

## Resumen ejecutivo

**IncidentFlow** es una plataforma web para centralizar el registro, asignación, seguimiento, auditoría y resolución de incidencias de soporte técnico para TechSolutions. Está construida como un monolito modular en tres contenedores Docker Compose (`web` en React/TypeScript/Vite/Nginx, `api` en Node.js 22/Express/TypeScript y `db` en PostgreSQL 16).

La verificación ejecutada al **1 de enero de 2027** confirmó:
- **21/21 pruebas unitarias** aprobadas con **100 % de cobertura de sentencias, ramas, funciones y líneas** sobre `incidencia.ts` y `gestor.ts`.
- **20/20 pruebas de integración** aprobadas contra una instancia real de PostgreSQL.
- **Compilaciones limpias** de backend (`tsc`) y frontend (`tsc && vite build`), incluyendo las correcciones de los defectos visuales **DF-002** y **DF-003**.
- **Pruebas de carga y estrés JMeter 5.6.3**: escenario obligatorio de 20 VU × 180 s con **p95 = 25 ms** (< 2000 ms) y **0 errores** en 3500 solicitudes; estrés hasta 60 VU sin errores (p95 = 34 ms, pico máximo puntual 2290 ms).
- **Normalización LF y limpieza de repositorio**: `.gitattributes` y `.editorconfig` explícitos, scripts ejecutables y remoción del rastreo de `jmeter.log`.
- **Workflow CI/CD completo** en `.github/workflows/ci.yml` estructurado en 5 jobs (`calidad-y-build`, `pruebas` con PG16, `seguridad`, `docker-y-smoke` con simulación de caída/recuperación de DB y `entrega-continua`), además de plantillas de Issues y Pull Requests.
- **7 capturas reales de alta resolución** en `docs/capturas/`, incluyendo el menú y vista **Administración de usuarios**.

---

## 1. Introducción

La gestión eficiente de incidencias operativas requiere trazabilidad completa, control de acceso basado en roles y visibilidad en tiempo real del estado de atención. IncidentFlow integra prácticas de **Desarrollo y Operaciones (DevOps)** —separación de ambientes, contenerización reproducible, automatización mediante scripts y pipeline CI/CD— con técnicas formales de **Verificación y Validación (V&V)** —pruebas unitarias de dominio, integración API/DB, matriz trazable de 52 casos, defectos registrados y pruebas de rendimiento con JMeter—.

## 2. Descripción del problema y objetivos

### Problema
TechSolutions gestionaba solicitudes de soporte mediante correo electrónico y hojas de cálculo aisladas, lo que generaba pérdida de contexto, ausencia de historial verificable, dificultad para asignar responsables, duplicidad de seguimiento y carencia de indicadores confiables sobre carga y prioridad.

### Objetivo general
Desarrollar, contenerizar, automatizar y verificar una plataforma web de gestión de incidencias con persistencia relacional, control de acceso por roles, auditoría de cambios y evidencias reproducibles de calidad y rendimiento.

### Objetivos específicos
1. Modelar reglas de negocio desacopladas en clases de dominio (`Incidencia` y `GestorIncidencias`).
2. Exponer una API REST segura con JWT revocable, contraseñas con bcrypt y persistencia PostgreSQL 16.
3. Proveer una interfaz React responsiva con Resumen, Incidencias, Detalle/Historial, Mi perfil y Administración de usuarios.
4. Automatizar preparación, ejecución, pruebas, recuperación ante fallos y CI/CD con Docker Compose y GitHub Actions.
5. Ejecutar y documentar una estrategia V&V con matriz de 52 casos, cobertura V8, defectos resueltos y pruebas JMeter.

## 3. Requerimientos y trazabilidad

### Requerimientos funcionales

| Código | Descripción | Verificación principal |
|---|---|---|
| RF01 | Registro de usuarios, hash seguro, unicidad de correo y edición de perfil | CP-I01, CP-I06, CP-S05, CP-N05 |
| RF02 | Inicio y cierre de sesión con revocación real de tokens JWT | CP-I02, CP-S02 |
| RF03 | Creación de incidencias con título (1–150), descripción y prioridad válida | CP-U01–U03, CP-I03, CP-L01, CP-N06 |
| RF04 | Consulta de incidencias por listado y detalle por identificador | CP-I03, CP-N04 |
| RF05 | Edición de datos y control de autorización (admin, creador o responsable) | CP-U11, CP-N01, CP-N02, CP-O01, CP-O02 |
| RF06 | Asignación de responsable exclusiva para rol `admin` | CP-U05, CP-N08, CP-O03 |
| RF07 | Ciclo de estados con transiciones válidas y fecha de resolución coherente | CP-U04, CP-I04, CP-N03, CP-L02 |
| RF08 | Filtrado por estado, prioridad y responsable, más búsqueda y paginación UI | CP-U07, CP-S06, CP-N07, CP-N09 |
| RF09 | Historial de cambios por incidencia y actividad reciente del sistema | CP-U09, CP-U10, CP-I04, CP-I10, CP-S03 |
| RF10 | Indicadores cuantitativos por estado y prioridad en el dashboard | CP-U08 |
| RF11 | Administración de usuarios (CRUD, roles, desactivación reversible y preservación de historial) | CP-S04, CP-I07–CP-I09 |

### Requerimientos no funcionales

| Código | Atributo | Criterio / Evidencia |
|---|---|---|
| RNF01 | Disponibilidad | Endpoint `/health` con verificación DB (200 ok / 503 fallo) y recuperación controlada |
| RNF02 | Rendimiento | Carga 20 VU × 180 s con p95 < 2000 ms (medido: **25 ms**, 0 errores) |
| RNF03 | Seguridad | bcrypt (cost 10), JWT con `version` revocable, RBAC servidor, SQL parametrizado |
| RNF04 | Portabilidad | Imágenes Docker Compose reproducibles para `dev`, `test` y `prod` |
| RNF05 | Mantenibilidad | Dominio OO desacoplado (`Incidencia`, `GestorIncidencias`, `Repositorio`) |
| RNF06 | Automatización | Scripts Bash (`setup/run/test/simular_fallo/performance`) y workflow GitHub Actions |
| RNF07 | Trazabilidad | Matriz de 52 casos CP-* vinculada a pruebas automatizadas y defectos |
| RNF08 | Observabilidad | Logs JSON estructurados por solicitud (método, ruta, estado, ms) sin credenciales |

## 4. Arquitectura y separación de responsabilidades

La arquitectura es un **monolito modular contenerizado** en tres servicios comunicados por red privada Docker Compose:
1. **`web` (Frontend):** React 19 + TypeScript compilado con Vite y servido por Nginx (`nginx.conf`), que enruta `/api/` hacia `http://api:3000`.
2. **`api` (Backend):** Node.js 22 + Express 5 + TypeScript. Separa en capas: enrutamiento HTTP (`app.ts`), arranque (`server.ts`), dominio (`incidencia.ts`), coordinación (`gestor.ts`) y persistencia (`repositorio.ts`).
3. **`db` (Datos):** PostgreSQL 16 con volumen persistente, esquema inicializado por `backend/db/001_schema.sql` y healthcheck `pg_isready`.

## 5. Modelo de datos y persistencia

Tres tablas relacionales garantizan integridad referencial y restricciones de dominio:
- **`usuarios`:** `id`, `nombre VARCHAR(100)`, `email VARCHAR(150) UNIQUE`, `password_hash TEXT`, `version INT DEFAULT 0`, `rol CHECK ('admin','usuario')`, `activo BOOLEAN DEFAULT TRUE`.
- **`incidencias`:** `id`, `titulo VARCHAR(150) CHECK (length(trim(titulo)) > 0)`, `descripcion TEXT`, `prioridad CHECK ('baja','media','alta','critica')`, `estado CHECK ('pendiente','en_proceso','resuelta','cerrada')`, `creador_id FK`, `responsable_id FK NULL`, `fecha_registro TIMESTAMPTZ`, `fecha_resolucion TIMESTAMPTZ CHECK (fecha_resolucion >= fecha_registro)`.
- **`historial`:** `id`, `incidencia_id FK ON DELETE CASCADE`, `usuario_id FK`, `detalle TEXT`, `fecha TIMESTAMPTZ`.

Las operaciones de creación y actualización en `RepositorioPg` se ejecutan dentro de transacciones explícitas (`BEGIN / COMMIT / ROLLBACK`) para mantener sincronizados los registros de `incidencias` e `historial`.

## 6. Reglas de negocio del dominio

| Regla | Descripción |
|---|---|
| Título | Recortado con `trim()`; longitud entre 1 y 150 caracteres. |
| Prioridad | Solo `baja`, `media`, `alta` o `critica`. |
| Estado inicial | Toda incidencia nueva inicia en `pendiente`. |
| Transiciones válidas | `pendiente → en_proceso`; `en_proceso → pendiente | resuelta`; `resuelta → en_proceso | cerrada`; `cerrada → en_proceso` (reapertura). |
| Fecha de resolución | No puede ser anterior a `fecha_registro`; se limpia al reabrir/volver a `en_proceso` o `pendiente`. |
| Edición | Solo `admin`, creador o responsable; prohibida si está `cerrada`. Validación atómica antes de mutar el objeto; el historial guarda solo los campos modificados. |
| Asignación | Exclusiva de `admin`; valida que el responsable exista y esté activo; prohibida si está `cerrada`. |
| Eliminación | Exclusiva de `admin`; borra en cascada su historial. |
| Desactivación de usuario | Reversible (`activo = FALSE`, `version += 1`); revoca sesiones sin perder incidencias ni historial. |

## 7. Contrato de API REST

La API expone 21 rutas (1 operativa, 2 públicas y 18 autenticadas; de estas, 6 exclusivas de administrador):

| Método | Ruta | Acceso | Propósito | Códigos HTTP |
|---|---|---|---|---|
| GET | `/health` | Pública | Verificar conectividad con PostgreSQL | 200, 503 |
| POST | `/api/registro` | Pública | Registrar usuario nuevo con hash bcrypt | 201, 400, 409 |
| POST | `/api/login` | Pública | Autenticar usuario activo y emitir JWT | 200, 401 |
| POST | `/api/logout` | Autenticado | Revocar sesiones incrementando `version` | 204, 401 |
| GET | `/api/perfil` | Autenticado | Obtener perfil del usuario autenticado | 200, 401 |
| PATCH | `/api/perfil` | Autenticado | Actualizar nombre del perfil propio | 200, 400, 401 |
| GET | `/api/usuarios` | Autenticado | Listar usuarios para filtros y responsables | 200, 401 |
| GET | `/api/admin/usuarios` | Admin | Listado completo de usuarios (incluye correo) | 200, 401, 403 |
| POST | `/api/admin/usuarios` | Admin | Crear usuario administrativo o estándar | 201, 400, 403, 409 |
| PATCH | `/api/admin/usuarios/:id` | Admin | Editar datos, rol, clave o reactivar (sin auto-degradación) | 200, 400, 403, 404, 409 |
| DELETE | `/api/admin/usuarios/:id` | Admin | Desactivación lógica reversible con revocación de sesión | 200, 400, 403, 404 |
| GET | `/api/actividad` | Autenticado | Últimos 10 eventos de historial del sistema | 200, 401 |
| GET | `/api/indicadores` | Autenticado | Totales por estado y prioridad | 200, 401 |
| POST | `/api/incidencias` | Autenticado | Crear nueva incidencia y evento inicial | 201, 400, 401 |
| GET | `/api/incidencias` | Autenticado | Listar con filtros `estado`, `prioridad`, `responsableId` | 200, 400, 401 |
| GET | `/api/incidencias/:id` | Autenticado | Consultar detalle de una incidencia | 200, 400, 401, 404 |
| GET | `/api/incidencias/:id/historial` | Autenticado | Consultar historial cronológico | 200, 400, 401, 404 |
| PATCH | `/api/incidencias/:id` | Autorizado | Editar título, descripción y/o prioridad | 200, 400, 403, 404 |
| PUT | `/api/incidencias/:id/estado` | Autorizado | Transición de estado con auditoría | 200, 400, 403, 404 |
| PUT | `/api/incidencias/:id/responsable` | Admin | Asignar responsable válido | 204, 400, 403, 404 |
| DELETE | `/api/incidencias/:id` | Admin | Eliminar incidencia y su historial | 204, 400, 403, 404 |

## 8. Metodología ágil y trazabilidad

Se adopta **Kanban** con columnas **Pendiente → En curso → En revisión → Hecho** y backlog documentado en [`organizacion_agil.md`](./organizacion_agil.md) (B01–B12). Para formalizar la trazabilidad en GitHub se incorporaron:
- `.github/ISSUE_TEMPLATE/bug_report.yml` (reporte de defectos vinculado a `CP-*`).
- `.github/ISSUE_TEMPLATE/feature_request.yml` (tareas/mejoras vinculadas a `RF/RNF`).
- `.github/ISSUE_TEMPLATE/qa_task.yml` (QA, JMeter, CI/CD y documentación).
- `.github/pull_request_template.md` (lista de verificación CRLF, secretos, tests y CI).

## 9. Infraestructura, ambientes y automatización

- **Ambientes aislados:** `dev` (8080/3000, PostgreSQL publicado con `DB_HOST_PORT`), `test` (8081/3001, DB interna) y `prod` local de demostración (8082/3002, DB interna).
- **Normalización LF:** `.gitattributes` explícito para código/scripts/docs y archivos binarios, más `.editorconfig` con `end_of_line = lf` y `insert_final_newline = true`. Permisos ejecutables `+x` en los 5 scripts Bash y remoción del rastreo de `jmeter.log`.
- **Scripts:** `setup.sh`, `run.sh`, `test.sh`, `scripts/simular_fallo.sh` y `performance/run.sh`.

## 10. Integración y Entrega Continua (GitHub Actions)

El workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) ejecuta **5 jobs** en `push`/`pull_request` a `main` y `workflow_dispatch`:
1. **`calidad-y-build`:** auditoría de saltos de línea LF, detección de secretos/`.log` rastreados, `bash -n`, `npm ci`, compilación backend/frontend y subida de artefactos `build-dist`.
2. **`pruebas`:** servicio efímero `postgres:16-alpine` con healthcheck, pruebas unitarias con cobertura V8 (`npm test`), pruebas de integración (`npm run test:int`) y subida del artefacto `backend-coverage`.
3. **`seguridad`:** auditoría bloqueante de dependencias de producción (`npm audit --omit=dev --audit-level=high`) en backend y frontend, más reportes JSON completos como artefacto `npm-audit-reports`.
4. **`docker-y-smoke`:** validación Compose para `dev`/`test`/`prod`, build de imágenes Docker, arranque de stack efímero, verificación HTTP 200 web, `/health` ok, login admin, `GET /api/admin/usuarios` 200, simulación de caída DB (`/health` → 503) y recuperación (`/health` → 200), y limpieza `down -v`.
5. **`entrega-continua`:** en `push` a `main` o `workflow_dispatch`, genera `release-manifest.json`, resume el resultado en `$GITHUB_STEP_SUMMARY` y publica el paquete verificable `incidentflow-release-<sha>`.

## 11. Seguridad y análisis de amenazas

Se implementan bcrypt (cost 10), JWT expirables (2 h) con revocación por `version` en base de datos, validación de estado `activo=TRUE` en cada petición protegida, autorización RBAC estricta en servidor, consultas SQL parametrizadas y lista blanca de columnas en `PATCH /api/admin/usuarios/:id`.

Riesgos residuales documentados: los archivos `envs/*.env` se retiraron del árbol en `48fc596`, pero el commit inicial `705c22b` conserva el historial (secretos rotados el 30-12-2026); no se incluyen TLS público, rate limiting ni auditoría externa de penetración en este ambiente académico local.

## 12. Estrategia y resultados de V&V (01-01-2027)

Ver detalle completo en [`plan_pruebas.md`](./plan_pruebas.md), [`casos_prueba.md`](./casos_prueba.md) y [`resultado_pruebas_final.md`](./resultado_pruebas_final.md):
- **Estrategia de integración:** ascendente: primero el dominio con un repositorio simulado, después la API con PostgreSQL real y al final el sistema completo. Así un fallo se localiza en la capa recién integrada (justificación en el plan).
- **Unitarias (Vitest):** 21/21 aprobadas; **100 % Stmts / Branch / Funcs / Lines** en `gestor.ts` e `incidencia.ts`.
- **Integración (Vitest + Supertest + PostgreSQL):** 20/20 aprobadas en 1,04 s cubriendo registro, login, CRUD, historial, permisos, perfil, actividad, filtros, CRUD administrativo de usuarios, revocación y preservación de trazabilidad.
- **Escenarios por rol:** usuario, responsable y administrador recorren una incidencia completa en Chromium; 11/11 pasos.
- **Matriz completa:** 52 casos trazados (`CP-U01`–`U11`, `CP-I01`–`I10`, `CP-S01`–`S12`, `CP-N01`–`N09`, `CP-L01`–`L02`, `CP-O01`–`O03`, `CP-P01`–`P05`).

## 13. Pruebas de rendimiento (Apache JMeter 5.6.3)

| Escenario | VU | Duración | Muestras listado | Errores | Mín. | Prom. | p90 | p95 | p99 | Máx. | Throughput (req/s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Carga | 20 | 180 s | 3480 | 0 | 1 ms | 12.87 ms | 21 ms | **25 ms** | 40 ms | 69 ms | 19.71 |
| Estrés | 20 | 60 s | 1135 | 0 | 2 ms | 9.86 ms | 15 ms | **18 ms** | 30 ms | 44 ms | 19.77 |
| Estrés | 40 | 60 s | 2239 | 0 | 1 ms | 14.74 ms | 18 ms | **22 ms** | 44 ms | 1073 ms | 38.75 |
| Estrés | 60 | 60 s | 3294 | 0 | 0 ms | 28.74 ms | 29 ms | **34 ms** | 429 ms | 2290 ms | 57.01 |

**Representatividad:** 20 usuarios concurrentes son adecuados para un equipo de soporte pequeño; cada uno consulta cerca de una vez por segundo, más rápido que una persona. Como el listado original casi no tenía datos (0,4 KB), se repitió en TEST con 1000 incidencias durante 60 s: 0 errores, p95 de 33 ms y 19,59 req/s, con respuestas de unos 194 KB.

**Punto de degradación:** JMeter no lo alcanzó con 60 usuarios. Se buscó aparte con `performance/degradacion.mjs` y 1000 incidencias, en Linux con 2 CPU virtuales y sin Docker, por lo que sus cifras no son comparables con las de la tabla:

| Usuarios | p95 | p99 | Req/s | Errores | RNF02 |
|---:|---:|---:|---:|---:|---|
| 100 | 9 ms | 12 ms | 94,7 | 0 | Cumple |
| 150 | 12 ms | 18 ms | 141,9 | 0 | Cumple |
| 200 | 179 ms | 226 ms | 180,5 | 0 | Cumple; empieza la degradación |
| 300 | 1026 ms | 1806 ms | 161,8 | 0 | Cumple |
| 400 | 2466 ms | 6443 ms | 152,0 | 0 | No cumple |

La API se satura cerca de 180 consultas por segundo; desde ahí, más usuarios solo alargan la espera. Con 20 incidencias soportó 1200 usuarios con p95 de 181 ms, así que el costo está en el tamaño del listado y la mejora prioritaria es paginarlo.

Todos los escenarios registraron **0 errores**. El escenario obligatorio de carga cumple RNF02 (**25 ms < 2000 ms**). Los reportes HTML/JTL completos se encuentran en `docs/performance/results/`.

## 14. Evidencia visual actualizada

Todas las capturas fueron obtenidas contra la aplicación real compilada y conectada a PostgreSQL (`docs/capturas/`):

1. [`login_escritorio.png`](./capturas/login_escritorio.png) — Pantalla de acceso (inicio de sesión y registro).
2. [`resumen_escritorio.png`](./capturas/resumen_escritorio.png) — Resumen de la operación con indicadores, barras de prioridad, actividad reciente con nombres resueltos, incidencias recientes y menú lateral **Usuarios**.
3. [`incidencias_escritorio.png`](./capturas/incidencias_escritorio.png) — Listado de incidencias con búsqueda, filtros, paginación y menú lateral **Usuarios**.
4. [`incidencias_celular.png`](./capturas/incidencias_celular.png) — Vista responsiva móvil (390×844) incluyendo navegación **Usuarios**.
5. [`detalle_incidencia.png`](./capturas/detalle_incidencia.png) — Modal de detalle con transiciones, edición, selector de responsable preservando usuario desactivado (`Diego Salazar (desactivado)`), historial y eliminación.
6. [`usuarios_escritorio.png`](./capturas/usuarios_escritorio.png) — Vista **Administración de usuarios** con tabla de usuarios, roles, estado activo/desactivado, acciones Editar/Desactivar/Reactivar y protección de la propia cuenta.
7. [`perfil_modal.png`](./capturas/perfil_modal.png) — Modal **Mi perfil** con correo en solo lectura y edición de nombre.

## 15. Defectos y riesgos registrados

Consultar la tabla completa en [`registro_defectos.md`](./registro_defectos.md):
- **DF-001 (Resuelto):** Conflicto en puerto host 5432 resuelto con `DB_HOST_PORT`.
- **DF-002 (Resuelto):** Tabla de incidencias renderizada debajo de la vista **Usuarios**; corregido en `frontend/src/main.tsx`.
- **DF-003 (Resuelto):** IDs numéricos sin resolver en **Actividad reciente**; corregido en `frontend/src/main.tsx`.
- **DF-004 (Resuelto):** `db` no volvía a iniciar tras reiniciar Docker; se añadió una política de reinicio.
- **DF-005 (Resuelto):** el pipeline fallaba por archivos `jmeter.log` versionados.
- **DF-006 (Resuelto):** el historial no reflejaba los cambios de descripción.
- **DF-007 (Resuelto):** la API permitía asignar incidencias a un usuario desactivado.
- **DF-008 (Resuelto):** los filtros con valores inexistentes devolvían una lista vacía en lugar de un error.
- **DF-009 (Resuelto):** el reporte JMeter de 1000 incidencias se veía sin estilos.
- **RT-001–RT-005:** `vitest` se actualizó a 4.1.12 (0 alertas) y se registraron 10 Issues. Los secretos del commit inicial se rotaron.

## 16. Conclusiones y recomendaciones

IncidentFlow cumple los requerimientos funcionales y no funcionales evaluables en un entorno académico reproducible, con evidencia automatizada, capturas actualizadas del módulo de usuarios, pipeline CI/CD completo y pruebas de rendimiento satisfactorias.

El pipeline de 5 jobs terminó en verde en [GitHub Actions](https://github.com/emyzuri/incidentflow/actions/runs/52867091984), los tres ambientes respondieron a la vez y la interfaz pasó 30/30 comprobaciones en Chromium, Firefox y WebKit.

Se recomienda:
1. Paginar `GET /api/incidencias` en el servidor.
2. Añadir HTTPS, límite de intentos de acceso y respaldos antes de un uso público.

## 17. Referencias

- [README del proyecto](../README.md)
- [Plan de pruebas](./plan_pruebas.md)
- [Matriz de casos](./casos_prueba.md)
- [Registro de defectos](./registro_defectos.md)
- [Resultado de validación local](./resultado_pruebas_final.md)
- [Organización ágil y backlog](./organizacion_agil.md)
- [Workflow CI/CD](../.github/workflows/ci.yml)
- [Escenario JMeter](../performance/listado.jmx)
