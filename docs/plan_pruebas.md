# Plan de Verificación y Validación (V&V)

**Producto:** IncidentFlow  
**Versión evaluada:** código del proyecto al 01-01-2027  
**Base:** requisitos del Proyecto Integrador de Fin de Curso  
**Estado:** plan aplicable; la ejecución queda diferenciada en la matriz de casos.

## 1. Objetivo

Verificar las reglas de negocio y la API de gestión de incidencias, comprobar
persistencia, autenticación, permisos y trazabilidad, y validar que las imágenes
y servicios puedan construirse y arrancar en el ambiente de demostración.

## 2. Alcance

Incluye registro, login/logout, perfil, incidencias, prioridades, estados,
asignación, filtros, historial, indicadores, acceso administrativo, health check,
contenedores, CI y pruebas de carga del listado.

Fuera de alcance de la ejecución local: despliegue en infraestructura pública,
TLS, recuperación ante desastre y accesibilidad certificada. No se afirma que
estos puntos hayan sido probados.

## 3. Requisitos trazados

| Requisito | Verificación principal |
|---|---|
| RF01–RF02 | CP-I01, CP-I02, CP-S05 |
| RF03–RF05 | CP-U01–CP-U04, CP-U11, CP-I03, CP-N02, CP-N03 |
| RF06–RF07 | CP-U04–CP-U05, CP-I04, CP-N01, CP-N08 |
| RF08–RF10 | CP-U07–CP-U10, CP-I10, CP-N07, CP-N09, CP-S03, CP-S06 |
| Escenarios por rol | CP-S10–CP-S12 |
| Reglas de negocio | CP-U02–CP-U06, CP-N01–CP-N06, CP-N08, CP-L01–CP-L02 |
| RNF01, RNF04, RNF08 | CP-S01; arranque Docker y revisión de logs |
| RNF02 | Escenario JMeter `carga-20-usuarios-180s`; CP-P02–CP-P05 |
| RNF03 | CP-I01 comprueba hash; revisión de autenticación |
| RNF05 | Revisión de módulos/clases y CP-O01–CP-O03 |
| Usabilidad y compatibilidad | CP-S07–CP-S09 |
| RNF06 | Workflow `.github/workflows/ci.yml` |
| RNF07 | Esta matriz y referencias CP-* en las pruebas |

## 4. Tipos, niveles y herramientas

- **Unitarias:** Vitest sobre `Incidencia` y `GestorIncidencias`; repositorio simulado
  para aislar reglas de dominio.
- **Integración/API:** Vitest + Supertest + PostgreSQL temporal real.
- **Compatibilidad y usabilidad:** Playwright sobre Chromium, Firefox y WebKit, en escritorio y móvil.
- **Validación con escenarios de usuario:** Playwright con tres personas (usuario, responsable
  y administrador) que recorren una incidencia de principio a fin.
- **Sistema:** llamadas HTTP a los flujos principales, permisos y health check.
- **Negativas y límites:** validaciones de datos, autorización, estado y fechas.
- **Orientación a objetos:** estado, métodos, excepciones e interacción gestor/repositorio.
- **Rendimiento:** Apache JMeter 5.6.3 en modo no-GUI local. Escenario de carga obligatorio:
  20 usuarios concurrentes durante 180 segundos; estrés escalonado de 20, 40 y
  60 usuarios durante 60 segundos por nivel.
  El punto de degradación se busca con `performance/degradacion.mjs`, de 20 a 600 usuarios.
- **Infraestructura:** Docker Compose, curl, logs de contenedores y workflow GitHub Actions.

### Estrategia de integración: ascendente

1. **Dominio aislado:** `Incidencia` y `GestorIncidencias` con un repositorio simulado.
2. **API y persistencia:** rutas, autenticación y `RepositorioPg` contra PostgreSQL 16 real.
3. **Sistema completo:** interfaz, proxy, API y base de datos.

Se eligió porque las reglas críticas están en el dominio, que no depende de otros módulos:
un fallo se localiza en la capa recién integrada y no hacen falta *stubs* de las capas
inferiores. Se descartó *big bang*, que dificulta encontrar el origen de un fallo, y la
descendente, que obligaría a simular la base de datos, donde están las restricciones y
transacciones que interesa comprobar.

## 5. Ambiente y datos

Desarrollo local: Docker Compose, API en 3000, web en 8080 y PostgreSQL en el
contenedor. Si el puerto de PostgreSQL del host está ocupado, DEV usa
`DB_HOST_PORT=5433`. Las pruebas de integración destruyen y recrean el esquema
`public` de `DATABASE_URL`; usar exclusivamente la base temporal que crea
`test.sh` o una base descartable dedicada. Nunca apuntar las pruebas a datos reales.

Los casos de rendimiento usan el administrador local creado desde `envs/dev.env`.
El script escribe las credenciales en un CSV temporal, lo elimina al terminar y
no las guarda en el JMX ni en los reportes.

## 6. Criterios de entrada y salida

**Entrada:** dependencias instaladas, build sin errores, Docker operativo,
`envs/dev.env` generado, servicios saludables y esquema inicializado.

**Salida:** todas las pruebas unitarias y de integración pasan; errores
documentados; web devuelve HTTP 200; `/health` devuelve `{"estado":"ok"}`; las
pruebas de carga registran p95, throughput y errores para análisis, sin declarar
cumplido RNF02 si p95 no queda bajo 2 s.

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Pruebas API borran el esquema | `test.sh` levanta una PostgreSQL temporal; nunca usar la DB DEV. |
| Puertos locales ocupados | Configurar `DB_HOST_PORT`; no detener procesos desconocidos. |
| Carga de 20–60 usuarios satura el portátil | Correr en DEV y documentar el entorno; el resultado medido tuvo p95 bajo 2 s y cero errores. |
| Credenciales de demo expuestas | Ignorar `envs/*.env`, no incluir claves en JMX, logs o commits. |
| Dependencias muestran alertas de auditoría | Revisar `npm audit` y actualizar en cambio controlado. |
| El pipeline falla en GitHub | Reproducir el paso en un clon limpio y registrar el defecto (caso DF-005). |

## 8. Defectos

Registrar cada defecto en [registro_defectos.md](./registro_defectos.md) con
severidad, reproducción, esperado/obtenido, estado y corrección. Reabrir un caso
fallido después de la corrección y conservar evidencia de la nueva ejecución.

## 9. Responsables y revisión

La ejecución, automatización y documentación del proyecto están distribuidas entre:
- **Emily Anahi Zurita Rivera** — Líder de Frontend y UI/UX.
- **Vicente Alejandro Rivadeneira Piñas** — Líder de Backend, API y Seguridad.
- **Danny Gabriel Allauca Guaranga** — Ingeniero DevOps y Rendimiento.
- **Mateo Alexander Arevalo Llangari** — Líder de QA y Documentación.
