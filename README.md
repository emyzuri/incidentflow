# IncidentFlow

[![CI/CD](https://github.com/emyzuri/incidentflow/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/emyzuri/incidentflow/actions/workflows/ci.yml)

Plataforma web de gestión de incidencias para TechSolutions. Incluye frontend
React, API REST en Node/Express, PostgreSQL, Docker Compose, scripts de ambiente
y workflow de CI/CD.

## Equipo y roles

| Integrante | Rol | Responsabilidades principales |
|---|---|---|
| Emily Anahi Zurita Rivera | Líder de Frontend y UI/UX | Interfaz React/TypeScript/Vite, diseño responsivo, accesibilidad, corrección de defectos visuales (DF-002/DF-003) y evidencias visuales |
| Vicente Alejandro Rivadeneira Piñas | Líder de Backend, API y Seguridad | API REST Node.js/Express, modelo OO, persistencia PostgreSQL, autenticación JWT revocable, bcrypt y RBAC |
| Danny Gabriel Allauca Guaranga | Ingeniero DevOps y Rendimiento | Docker Compose (`dev`/`test`/`prod`), scripts Bash, normalización LF, pipeline CI/CD en GitHub Actions y pruebas Apache JMeter |
| Mateo Alexander Arevalo Llangari | Líder de QA y Documentación | Plan de pruebas V&V, matriz de 52 casos, suite Vitest/Supertest, registro de defectos, organización ágil e informe técnico |

## Requisitos

- Docker Desktop con el motor iniciado.
- Node.js 22+ y npm (para `setup.sh` y pruebas locales).
- Bash.
- Apache JMeter (para ejecutar los escenarios de carga y estrés).

## Preparar y ejecutar

Desde la raíz del proyecto:

```bash
bash setup.sh
bash run.sh dev
```

Abrir [http://localhost:8080](http://localhost:8080). La API responde en
`http://localhost:3000`; `GET /health` verifica la DB. La cuenta administrativa
de demostración usa `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `envs/dev.env`; ese
archivo es local/ignorado y no se debe compartir ni subir al repositorio.

Si el puerto host 5432 ya está ocupado:

```bash
DB_HOST_PORT=5433 bash run.sh dev
```

Comandos de operación:

```bash
bash run.sh dev ps
bash run.sh dev logs
bash run.sh dev down
```

`bash setup.sh` conserva los archivos de entorno que ya existen. Si necesitas
recuperar la contraseña de demostración, revisa `envs/dev.env` localmente.

## Ambientes

`envs/dev.env`, `envs/test.env` y `envs/prod.env` separan secretos y puertos.
Cada uno tiene proyecto/volumen Compose propios. `dev` publica PostgreSQL para
depuración; `test` y `prod` no lo publican. PROD es demostración local, no un
despliegue público endurecido ni protegido con HTTPS.

Los archivos `envs/*.env` son locales e ignorados por Git. El commit inicial los
incluyó por error; esos secretos se rotaron el 30-12-2026. Si tu copia local es
anterior a esa fecha, borra tus `envs/*.env` y los volúmenes de prueba, y ejecuta
`bash setup.sh` de nuevo.

## Pruebas y builds

```bash
bash test.sh
```

Este script construye TypeScript y frontend, ejecuta unit tests y usa una
instancia PostgreSQL temporal para integración. Al ejecutar integración se
recrea el esquema de esa base temporal. Si se ejecuta manualmente, `DATABASE_URL`
debe apuntar a una base descartable: **la suite borra su esquema `public`**.

Ejecución directa:

```bash
cd backend && npm test
cd backend && npm run build
cd frontend && npm run build
```

### Navegadores

Con el ambiente TEST activo, comprueba el flujo completo, los formularios y la vista
móvil en Chromium, Firefox y WebKit:

```bash
pip install playwright && playwright install chromium firefox webkit
python3 scripts/prueba_navegadores.py
```

Para recorrer una incidencia con los tres roles (usuario, responsable y administrador):

```bash
python3 scripts/prueba_escenarios.py
```

## Rendimiento

El escenario JMeter hace login y consulta el listado autenticado:

```bash
bash performance/run.sh smoke
bash performance/run.sh load
bash performance/run.sh stress
```

`load` ejecuta 20 usuarios durante 180 segundos; `stress` corre 20, 40 y 60
usuarios durante 60 segundos por nivel. Requiere Docker Desktop, el stack DEV
activo y `envs/dev.env`. HTML/JTL se generan en `docs/performance/results/`.
Antes de informar RNF02, comparar el p95 medido contra 2 segundos y documentar
hardware, versión Docker, datos y porcentaje de error.

Para buscar el punto de degradación, sin JMeter y con la API activa:

```bash
BASE=http://127.0.0.1:3001 EMAIL=admin@incidentflow.test CLAVE='<clave de envs/test.env>' \
  node performance/degradacion.mjs 20,60,100,200,400 20
```

## DevOps / CI-CD

El workflow [CI/CD](.github/workflows/ci.yml) se ejecuta en `push` y `pull_request`
a `main`, y manualmente con `workflow_dispatch`. Consta de **5 jobs**:

1. **`calidad-y-build`:** verifica saltos de línea LF (sin CRLF), bloquea archivos `.env`/`*.log` rastreados, valida sintaxis Bash (`bash -n`), compila backend/frontend y sube `build-dist`.
2. **`pruebas`:** levanta PostgreSQL 16 efímero, ejecuta las 21 pruebas unitarias con cobertura V8 y las 20 de integración, y sube `backend-coverage`.
3. **`seguridad`:** ejecuta `npm audit --omit=dev --audit-level=high` en backend/frontend y publica `npm-audit-reports` (incluyendo `devDependencies`).
4. **`docker-y-smoke`:** valida Compose (`dev`, `test`, `prod`), construye imágenes Docker, levanta un stack temporal, verifica HTTP 200 web, `/health`, login admin, `/api/admin/usuarios` y simula caída (503) / recuperación (200) de PostgreSQL.
5. **`entrega-continua`:** en `push` a `main` o `workflow_dispatch`, genera `release-manifest.json`, resume el resultado en Actions y publica `incidentflow-release-<sha>`.

El repositorio incluye además `.gitattributes` y `.editorconfig` (LF obligatorio),
plantillas de Issues en `.github/ISSUE_TEMPLATE/` y plantilla de Pull Request en
`.github/pull_request_template.md`. Ejecución correcta de los
5 jobs: [run 52867091984](https://github.com/emyzuri/incidentflow/actions/runs/52867091984).

Para evidencias locales:

```bash
docker build -t incidentflow-api backend
docker images
docker compose --env-file envs/dev.env -f compose.yaml -f compose.dev.yaml config
bash run.sh dev ps
bash run.sh dev logs
bash scripts/simular_fallo.sh dev
```

## Funcionalidades

- Registro/login/logout; contraseñas con bcrypt y sesiones JWT revocables.
- Creación, consulta, edición, asignación, cambios de estado e historial.
- Filtros por estado, prioridad y responsable; indicadores del dashboard.
- Perfil editable (nombre), CRUD administrativo de usuarios con desactivación reversible,
  revocación de sesiones y preservación de incidencias/historial; actividad reciente.
- CRUD completo de incidencias. El historial es inmutable desde la interfaz para conservar auditoría.
- Health check, logs JSON, Docker Compose y flujo CI.

## Entregables V&V

- [Plan de pruebas](docs/plan_pruebas.md)
- [Matriz de casos](docs/casos_prueba.md)
- [Registro de defectos y riesgos](docs/registro_defectos.md)
- [Organización ágil y backlog](docs/organizacion_agil.md)
- [Informe técnico (Markdown)](docs/informe_tecnico.md)
- [Informe técnico (PDF, 20 páginas)](docs/informe_tecnico.pdf)
- [Resultado de validación](docs/resultado_pruebas_final.md)
- [Evidencias: pipeline, contenedores, pruebas, navegadores y recuperación](docs/evidencias)
- [Guion de defensa](docs/guion_defensa.md)

Las **7 capturas actualizadas** de la aplicación real (incluyendo **Resumen**,
**Incidencias** en escritorio y móvil, **Detalle**, **Mi perfil**, **Acceso** y
**Administración de usuarios** con el menú lateral **Usuarios**) están en
[docs/capturas](docs/capturas).

Los defectos, riesgos y tareas se registran en **Issues** con
`bash scripts/crear_issues.sh` (requiere GitHub CLI autenticado). El PDF se regenera
con `python3 scripts/generar_pdf.py`.
