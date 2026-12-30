# IncidentFlow

[![CI](https://github.com/emyzuri/incidentflow/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/emyzuri/incidentflow/actions/workflows/ci.yml)

Plataforma web de gestión de incidencias para TechSolutions. Incluye frontend
React, API REST en Node/Express, PostgreSQL, Docker Compose, scripts de ambiente
y workflow de CI/CD.

## Equipo y roles

Asignación de referencia tomada de la organización del proyecto; cada integrante
debe confirmarla antes de la entrega final.

| Integrante | Rol / responsabilidad |
|---|---|
| Emily | Frontend y usabilidad |
| Alejandro | API y autenticación |
| Danny | Docker, automatización y pruebas JMeter |
| Mate | QA, pruebas y documentación |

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

Los archivos `envs/*.env` son locales e ignorados por Git. En este repositorio
se habían versionado archivos de ambiente en el commit inicial: rota todas las
contraseñas y secretos que hayan tenido valores reales, aunque luego elimines
los archivos del último commit, porque Git conserva el historial.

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

## DevOps / CI

El workflow [CI](.github/workflows/ci.yml) se ejecuta en `push` y `pull_request`
a `main`, y manualmente desde GitHub Actions. Usa PostgreSQL 16 temporal para
builds y pruebas unitarias/de integración, valida la configuración Compose y
construye las imágenes Docker. Requiere que el commit esté subido para que GitHub
lo ejecute; la existencia del YAML o del badge no demuestra un run exitoso.
La simulación de caída/recuperación se realiza aparte en local con
`scripts/simular_fallo.sh`.

No se deben confundir los reportes de pruebas locales con la ejecución remota.
Tras subir los cambios, revisar el run real y registrar su URL/resultado en el
informe.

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
- [Informe técnico](docs/informe_tecnico.md)

Las capturas actuales están en [docs/capturas](docs/capturas). Falta una captura
auténtica de la vista **Usuarios** con una sesión administradora; no sustituirla
por datos o una imagen simulados.

La evidencia de ejecución debe reflejar la versión y fecha correctas. Los casos de
la matriz marcados pendientes, el rendimiento, el run remoto de CI, las actas
reales y la revisión de `npm audit` requieren ejecución/evidencia del equipo; no
se deben presentar como resultados realizados.
