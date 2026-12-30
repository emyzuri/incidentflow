# Informe técnico — IncidentFlow

**Proyecto Integrador de Fin de Curso**  
**Carrera:** Ingeniería de Software — Octavo nivel  
**Asignaturas:** Desarrollo y Operaciones de Software; Verificación y Validación de Software  
**Fecha de consolidación:** 30 de diciembre de 2026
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

Se añadió `.github/workflows/ci.yml` para ejecutarse en push y pull request a
`main`, además de permitir ejecución manual (`workflow_dispatch`). Se fija
Node.js 22, se instala con `npm ci` usando los lockfiles del backend y frontend,
y se proporciona PostgreSQL 16 efímero como servicio para las pruebas de
integración. Después se ejecuta `bash test.sh`, se valida la configuración de
Compose y se construyen las imágenes del API y la web.

La configuración local no demuestra ejecución remota. La consulta de GitHub
realizada el 30-12-2026 devolvió cero workflows y cero runs visibles en el
repositorio; por tanto, el YAML nuevo aún debe subirse y el resultado debe
comprobarse en Actions. No se afirma que la simulación de fallo/recuperación se
ejecute en CI: se conserva como verificación manual con
`scripts/simular_fallo.sh`. Registrar aquí el enlace, commit, resultado y hora
del primer run real después de que GitHub lo ejecute.

## 9. Estrategia de V&V

Vitest cubre clases de dominio y gestor; Supertest valida API y PostgreSQL; los
escenarios negativos y límite comprueban reglas; los casos OO prueban estado,
excepciones y repositorio simulado. La matriz [casos_prueba.md](./casos_prueba.md)
relaciona CP con requerimientos y evidencia. [plan_pruebas.md](./plan_pruebas.md)
describe alcance, criterios, riesgos y herramientas.

## 10. Resultados de pruebas

El registro previo del proyecto consigna una ejecución local de `bash test.sh`
con 17 pruebas unitarias, 17 de integración y builds backend/frontend exitosos.
Ese resultado es evidencia local previa, no el resultado del workflow remoto ni
una repetición de esta corrección. Las pruebas de integración cubren además CRUD de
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
flujo de soporte. El YAML del CI ya está preparado en el cambio local, pero no se
observó un workflow ni una ejecución remota en GitHub en la consulta del
30-12-2026. El cierre académico requiere un run remoto real, revisión de alertas
de dependencias con conectividad y material auténtico del equipo
(actas/capturas/defensa) que no puede inferirse del código.

## 14. Recomendaciones

1. Conservar los reportes JMeter y, para mayor rigor, repetirlos en un ambiente
   representativo de despliegue.
2. Ejecutar `cd backend && npm audit` con conectividad; evaluar actualizaciones compatibles,
   ejecutar build/tests y documentar el resultado.
3. Subir el workflow y conservar el enlace/resultado de una ejecución real de GitHub Actions.
4. Capturar la vista Usuarios con una sesión administradora real y registrar fecha/commit.
5. Confirmar integrantes/roles, completar actas auténticas y guion de defensa.
6. Rotar secretos que hayan tenido valores reales en los `.env` previamente versionados.
7. No presentar el ambiente local de demostración como producción segura.

## 15. Usuarios, responsabilidades y permisos

Se consideran dos perfiles de aplicación. El rol `usuario` puede registrarse,
iniciar y cerrar sesión, editar su nombre de perfil, consultar las incidencias y
participar en las operaciones permitidas por las reglas del dominio. Puede
modificar una incidencia si es su creador o responsable; el dominio valida esta
condición antes de persistir cambios. El rol `admin` puede, adicionalmente,
asignar responsables, eliminar incidencias, consultar la administración de
usuarios y crear, editar, desactivar o reactivar cuentas. El cliente oculta
opciones administrativas a los demás usuarios, pero la autorización decisiva se
aplica en el API.

La asignación del equipo que sirve como referencia de trabajo es Emily
(frontend/usabilidad), Alejandro (API/autenticación), Danny
(Docker/automatización/JMeter) y Mate (QA/pruebas/documentación). No existe en
este repositorio evidencia de aceptación individual, asistencia o reparto
histórico; por ello la asignación no se presenta como acta ni como prueba de
participación. El equipo debe confirmarla antes de entregar.

El requisito de desactivación es reversible y no equivale a borrar al usuario.
Al desactivar se incrementa la versión de sesión, se impide login y las
solicitudes con tokens anteriores dejan de autorizarse. Las referencias desde
incidencias e historial se mantienen, para no perder la atribución de acciones.
La propia cuenta activa del administrador no puede desactivarse ni degradarse
desde estas operaciones; evita que una operación administrativa deje al sistema
sin su actor de control.

## 16. Flujos funcionales principales

### Acceso y sesión

El alta recibe nombre, correo y contraseña. El API normaliza el correo,
comprueba longitudes y formato básico, deriva un hash con bcrypt y responde con
un identificador/perfil, nunca con el hash. Un correo repetido produce conflicto.
El login compara la contraseña con el hash y emite un JWT de duración limitada.
El middleware valida firma y versión de sesión y consulta además que el usuario
exista y esté activo. El logout incrementa la versión almacenada, lo que revoca
el token antes de su expiración nominal.

### Gestión de incidencias

La creación requiere autenticación y registra el usuario creador. La consulta
por listado admite filtros por estado, prioridad y responsable; la vista
principal muestra indicadores y actividad reciente. El detalle muestra el
historial, habilita transiciones permitidas y, para administradores, selección
de responsable y eliminación. La interfaz incluye búsqueda por título y
paginación local en el listado. La carga autenticada usada en JMeter se enfocó
en este listado; no representa todos los flujos ni mezcla el tiempo de login
con la latencia de consulta.

### Administración y perfil

El administrador dispone de listado con nombre, correo, rol, estado y acciones
de edición, cambio de rol, desactivación y reactivación. La pantalla limita la
edición de rol/contraseña para la propia cuenta donde corresponde y solicita
confirmación antes de desactivar. El formulario de perfil permite cambiar el
nombre y presenta el correo como solo lectura. Las respuestas de error se
exhiben como avisos en la aplicación; deben cotejarse contra las respuestas
reales del servidor al ejecutar pruebas manuales.

## 17. Reglas de negocio del dominio

Las reglas se centralizan en `Incidencia` y `GestorIncidencias` para que no
dependan exclusivamente de controles visuales:

| Regla | Comportamiento |
|---|---|
| Título | Se recorta; debe tener entre 1 y 150 caracteres. |
| Prioridad | Solo se admiten baja, media, alta o crítica. |
| Estado inicial | Toda incidencia nueva comienza pendiente. |
| Transiciones | Pendiente → en proceso; en proceso → pendiente o resuelta; resuelta → en proceso o cerrada; cerrada → en proceso (reapertura). |
| Resolución | La fecha de resolución no puede ser anterior a la fecha de registro; al volver a un estado no resuelto se limpia. |
| Edición | Requiere admin, creador o responsable y la incidencia no debe permanecer cerrada. |
| Asignación | Solo un administrador asigna; el responsable debe existir. |
| Eliminación | La operación del gestor requiere rol admin. |
| Historial | Los cambios se agregan como eventos para mantener trazabilidad; la interfaz no permite editar eventos existentes. |

El método de edición valida el título y la prioridad antes de mutar el objeto. Si
una validación falla, evita persistir una modificación parcial. Estas reglas se
verifican con pruebas unitarias del dominio y con pruebas de integración sobre
las rutas del API. La validación en PostgreSQL complementa las reglas en
aplicación mediante `CHECK`, `NOT NULL`, claves foráneas y unicidad; las dos
capas reducen estados inválidos, pero no sustituyen una migración formal para
cambios de esquema futuros.

## 18. Modelo de datos y persistencia

El esquema relacional contiene tres entidades principales. `usuarios` conserva
identificador, nombre, correo único, hash de contraseña, versión de sesión, rol
y estado activo. `incidencias` conserva título, descripción, prioridad, estado,
creador, responsable opcional y fechas de registro/resolución. `historial`
relaciona cada evento con una incidencia, un usuario actor, detalle y fecha.
Las relaciones de creador/responsable y actor de historial utilizan claves
foráneas, lo que da integridad referencial.

La eliminación de una incidencia elimina sus registros de historial por
`ON DELETE CASCADE`; esto corresponde a la acción administrativa de borrado y
debe considerarse al usarla con información que se requiera conservar. La
desactivación de un usuario no borra filas, porque los datos existentes todavía
necesitan identificar a creadores, responsables y actores del historial. Los
campos de estado y prioridad tienen restricciones de dominio en SQL. Las fechas
se almacenan con zona horaria (`TIMESTAMPTZ`), mientras la UI las muestra según
la configuración local del navegador.

`RepositorioPg` separa las consultas SQL del modelo de dominio. El gestor usa
una interfaz de repositorio que permite sustituir PostgreSQL por un doble en
pruebas unitarias; las pruebas de API vuelven a introducir una base PostgreSQL
real para cubrir integración. El setup de pruebas recrea el esquema `public`,
por lo que no se debe dirigir `DATABASE_URL` a una base de desarrollo,
producción ni a datos de terceros.

## 19. Contrato de API y manejo de errores

La API está expuesta bajo `/api`, con `/health` como endpoint de disponibilidad
que prueba la conexión a la base. Las rutas de registro y login son públicas;
las rutas de perfil, usuarios, incidencias, actividad e indicadores requieren
token. Las rutas bajo `/api/admin/usuarios` aplican además autorización de
administrador. El contrato utiliza JSON y códigos HTTP para distinguir creación,
éxito, falta de autenticación, falta de permisos, datos inválidos, conflicto y
recurso inexistente.

| Grupo | Operaciones documentadas | Controles destacados |
|---|---|---|
| Sesión | registro, login, logout | hash, correo único, revocación por versión |
| Perfil | consulta y actualización de nombre | identidad obtenida del token |
| Usuarios | listado y CRUD administrativo | rol admin, validación, no auto-degradación, desactivación |
| Incidencias | CRUD, detalle, filtros, estado y responsable | dominio, permisos, existencia de responsable |
| Seguimiento | historial, indicadores y actividad | datos asociados a actores y orden temporal |
| Operación | `/health` | disponibilidad de DB; respuesta 503 si falla |

El middleware registra método, ruta, código de respuesta y duración en salida
JSON, sin registrar cuerpo ni credenciales. En caso de fallo de la DB, `/health`
responde `503`. Los errores de negocio se convierten en respuestas HTTP mediante
el manejador al final del API; la integración debe probar tanto las respuestas
esperadas como la ausencia de cambios persistidos en casos inválidos.

## 20. Seguridad, privacidad y amenazas consideradas

La autenticación protege rutas con JWT y contraseña derivada con bcrypt. El
middleware consulta la versión y estado activo del usuario en la base en cada
solicitud autenticada, por lo que un logout, cambio de contraseña o
desactivación revoca tokens existentes. Las consultas SQL usan parámetros para
valores de usuario; la actualización dinámica de perfil administrativo solo
incorpora nombres de columna definidos por el servidor, no campos suministrados
como identificadores SQL por el cliente.

Las amenazas consideradas en el alcance son: credenciales débiles o expuestas,
uso de una cuenta desactivada, modificación de datos por un rol no autorizado,
entradas inválidas que intenten producir estados inconsistentes y pérdida de
historial. Se mitigan parcialmente mediante políticas de longitud, hash,
control de rol, reglas del dominio, restricciones relacionales y pruebas
negativas. No se ha documentado una auditoría externa, prueba de penetración,
TLS público, control de abuso/rate limit, política de rotación implementada ni
análisis de amenazas formal. No debe inferirse seguridad de producción de estos
controles.

Los archivos `envs/dev.env`, `envs/test.env` y `envs/prod.env` se versionaron
históricamente en el repositorio. La configuración añadida los ignora y la
limpieza del estado de trabajo evita volver a incluirlos, pero no remueve sus
copias del commit inicial. Si esos archivos contenían valores reales, hay que
rotar las contraseñas, secretos JWT y demás credenciales; para borrarlos del
historial remoto se requiere una reescritura coordinada, revisión de forks y
clones y autorización antes de hacer push forzado.

## 21. Despliegue reproducible y separación de ambientes

Docker Compose organiza base de datos, API y web. La red de Compose permite al
API acceder a PostgreSQL por el nombre del servicio; el navegador accede a Nginx
y este enruta solicitudes API. El volumen de base conserva persistencia entre
reinicios. `dev`, `test` y `prod` reciben puertos y volúmenes distintos mediante
archivos de ambiente. La base solo se publica al host en la configuración DEV
de depuración, con posibilidad de elegir `DB_HOST_PORT` si el puerto habitual
está ocupado.

`setup.sh` comprueba herramientas, crea archivos de ambiente a partir de
ejemplos sin reemplazar los existentes e instala dependencias. `run.sh` facilita
arranque, estado, logs y apagado. El compose `prod` descrito aquí sigue siendo
una demostración local: no incluye un proveedor administrado, certificados
HTTPS, secretos de plataforma ni estrategia de respaldo/restauración probada.
La aplicación debe desplegarse en infraestructura endurecida antes de procesar
información real.

El build del API compila TypeScript y el build web genera recursos estáticos
para Nginx. CI construye ambas imágenes como verificación de reproducibilidad,
pero no las publica en un registro ni despliega automáticamente a producción.
Por ello, en este documento “CI” se refiere a integración continua y validación,
no a entrega continua con release o despliegue remoto.

## 22. Estrategia de pruebas, cobertura y límites

Las pruebas unitarias aíslan objetos y reglas con repositorios dobles. Esto
permite probar transiciones, permisos, límites de longitud y errores sin
dependencia de red. Las pruebas de integración levantan la aplicación Express
en memoria y usan Supertest contra PostgreSQL. El setup destruye y crea el
esquema, por lo que la suite exige una base desechable y se ejecuta en Actions
contra un servicio efímero. Builds separados detectan errores de compilación
en TypeScript del API y del frontend.

La evidencia registrada incluye 17 pruebas unitarias y 17 de integración. La
cobertura guardada para las dos clases de dominio informaba 100 % de líneas y
95.83 % de ramas; esa métrica se limita a los archivos seleccionados por la
configuración de Vitest y no significa que todo el sistema tenga esa cobertura.
Los casos manuales y de sistema que no cuentan con evidencia se mantienen como
pendientes. La matriz traza objetivos y resultados; los valores “Pasó” se
refieren a la ejecución registrada, no a una repetición de esta sesión.

JMeter ejecutó cinco perfiles documentados: smoke, carga de 20 usuarios durante
180 s y estrés de 20, 40 y 60 usuarios durante 60 s por nivel. La muestra
principal para la latencia del listado excluyó login y reportó p95, promedio,
máximo, throughput y errores. La ejecución medida tuvo cero errores JMeter; el
p95 del caso obligatorio de carga fue 25 ms en ese equipo. Los resultados son
descriptivos de una ejecución local; no incluyen percentiles por endpoint del
sistema completo, variabilidad estadística entre corridas ni equipo de
producción.

## 23. Integración continua y criterios de aceptación

El job de CI fija la versión principal de Node, usa lockfiles con `npm ci` y
prueba una base PostgreSQL controlada. Su secuencia verifica instalación
reproducible, compilación del API/frontend, pruebas unitarias, integración,
sintaxis/configuración Compose y construcción de imágenes. El acceso a Actions
requiere que el YAML esté en la rama remota y que la configuración del
repositorio permita ejecutar el workflow. Las ramas, reglas de protección y
requerimiento de checks son decisiones de configuración del repositorio y no se
establecen solo mediante el YAML.

La aceptación del workflow requiere: run real asociado al commit correcto,
job en estado `success`, logs sin omisiones y enlace que se pueda abrir desde el
repositorio. Si un run falla, se debe conservar el mensaje original, corregir
la causa y esperar una nueva ejecución; no se registra un run “exitoso” solo
porque el build pasó en un equipo local. La fecha de esta consolidación no
cuenta con ejecución remota verificable.

El workflow no sube artifacts de cobertura ni JMeter, no hace despliegue,
simulación de pérdida de DB o análisis de dependencias, y no publica imágenes.
La auditoría de npm queda pendiente, porque la evidencia anterior reportó
hallazgos de desarrollo sin detalle de paquetes. Estas funciones pueden
incorporarse posteriormente con requisitos de retención, permisos y manejo de
secretos; no se agregaron como pasos que den una apariencia de validación sin
haber sido probados.

## 24. Evidencia visual y trazabilidad documental

El directorio `docs/capturas` contiene dos capturas previas: la vista de
resumen de escritorio y el listado de incidencias en móvil. Ambas muestran
información de demostración y no equivalen a evidencia de la administración de
usuarios. El código de interfaz contiene navegación **Usuarios** y vista de
administración condicionada al rol `admin`, pero no se añadió una captura nueva
en esta corrección: Docker no estaba activo y no fue posible iniciar una sesión
real contra una base de demostración.

Para cerrar esta evidencia, arrancar el ambiente local, iniciar sesión con una
cuenta administradora de prueba y guardar una captura legible que muestre el
menú lateral y la tabla Usuarios. Revisar antes que no aparezcan correos o
contraseñas reales. Anotar en la matriz la fecha, versión/commit, navegador y
caso relacionado. La captura debe obtenerse de la aplicación en ejecución; no
fabricarla a partir de HTML, datos inventados o herramientas de diseño.

Las referencias de requisitos, pruebas, defectos y ejecución se distribuyen en
`plan_pruebas.md`, `casos_prueba.md`, `registro_defectos.md`,
`resultado_pruebas_final.md`, resultados JMeter y el YAML de CI. Esta
separación permite conservar archivos detallados sin repetir los logs enteros
en el cuerpo del informe. Antes de entrega, comprobar que cada enlace relativo
exista en la rama final y que los números de versión/fecha coincidan.

## 25. Limitaciones, decisiones pendientes y plan de cierre

La versión es una entrega académica local con pruebas automatizadas y
demostración en contenedores. No se evaluó despliegue público, alta
disponibilidad, respaldo, restauración, TLS, observabilidad centralizada ni
accesibilidad certificada. La búsqueda de vulnerabilidades de dependencias
requiere repetir `npm audit` con conectividad y revisar si las actualizaciones
son compatibles antes de aplicarlas. La evidencia de JMeter es de una sola
ejecución y debe repetirse si se exige reproducibilidad estadística.

El repositorio remoto consultado no reportó workflows, ejecuciones ni issues
abiertos al 30-12-2026; esto no coincide con descripciones previas que afirmaban
que ya existía un workflow configurado. Se añadió aquí el archivo de CI, pero
falta subirlo y confirmar su primer run. No se afirma que GitHub haya creado un
issue para esta lista de trabajo. El equipo debería registrar la corrección del
CI, rotación de credenciales, captura de usuarios, expansión/exportación final
del informe y revisión de dependencias como tareas trazables.

La extensión de un archivo Markdown no tiene paginación intrínseca. El informe
se amplió con secciones técnicas para acercarse al objetivo académico de 15–20
páginas, pero la cantidad exacta debe verificarse al exportarlo a la plantilla
institucional (tamaño de página, márgenes, tipografía, interlineado, tablas e
índice). No se deben agregar páginas vacías ni resultados no verificados para
alcanzar un número; ajustar diagramas propios, explicación técnica y anexos
relevantes si la exportación queda por debajo del rango.

## 26. Referencias de ejecución

- [README del proyecto](../README.md)
- [Plan de pruebas](./plan_pruebas.md)
- [Matriz de casos](./casos_prueba.md)
- [Registro de defectos](./registro_defectos.md)
- [Organización ágil y backlog](./organizacion_agil.md)
- [Escenario JMeter](../performance/listado.jmx)
