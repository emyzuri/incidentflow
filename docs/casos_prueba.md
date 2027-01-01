# Matriz de casos de prueba

**Convención de estado:** “Pasó” solo significa que el caso está asociado a una
prueba automatizada que pasó en una ejecución local registrada. “Pendiente” indica
que el procedimiento está diseñado, pero no se obtuvo resultado. Consultar el
resultado de la ejecución actual antes de presentar la matriz.

Esta matriz contiene 52 casos: 11 unitarios, 10 de integración, 12 de sistema/
funcionales, 11 negativos o de valores límite, 3 orientados a objetos y 5 de
rendimiento. Supera los mínimos funcionales de 25 casos definidos en la guía.

| ID | Req. | Objetivo | Precondiciones | Datos de entrada | Procedimiento | Resultado esperado | Resultado obtenido | Estado |
|---|---|---|---|---|---|---|---|---|
| CP-U01 | RF03, RF07 | Crear incidencia con datos válidos | Ninguna; prueba aislada en memoria | título `Fallo de red`, prioridad `alta` | Construir `Incidencia` | Inicia pendiente | Estado `pendiente` | Pasó |
| CP-U02 | RF03 | Rechazar título vacío | Ninguna; prueba aislada en memoria | título espacios | Construir `Incidencia` | `ReglaError` | `ReglaError` por el título | Pasó |
| CP-U03 | RF03 | Rechazar prioridad fuera del dominio | Ninguna; prueba aislada en memoria | `urgente` | Construir `Incidencia` | `ReglaError` | `ReglaError`: «Prioridad no válida» | Pasó |
| CP-U04 | RF05, RF07, RF09 | Cambiar estado válido y guardar cambio en objeto | Incidencia pendiente en memoria | pendiente → en proceso | Ejecutar `cambiarEstado` | Estado e historial se actualizan | Estado `en_proceso` y 1 evento | Pasó |
| CP-U05 | RF06 | Rechazar asignación a usuario inexistente | Repositorio simulado (mock) con una incidencia | ID no registrado | `GestorIncidencias.asignar` con repo simulado | Error y no guarda | Error; `guardar` no se invocó | Pasó |
| CP-U06 | Regla 6 | Restringir eliminación a admin | Repositorio simulado (mock) con una incidencia | actor usuario | `GestorIncidencias.eliminar` | Usuario recibe error; admin puede eliminar | Usuario: error; admin: 1 eliminación | Pasó |
| CP-U07 | RF08 | Filtrar por estado, prioridad y responsable | Repositorio simulado (mock) con una incidencia | filtros coincidentes/no coincidentes | `GestorIncidencias.filtrar` | Solo devuelve coincidencias | 1 coincidencia y 0 con otro responsable | Pasó |
| CP-U08 | RF10 | Calcular estadísticas | Repositorio simulado (mock) con una incidencia | incidencia pendiente/alta | `GestorIncidencias.indicadores` | Total y contadores consistentes | Total 1, pendiente 1, alta 1 | Pasó |
| CP-I01 | RF01, RNF03 | Registrar y persistir usuario con hash | PostgreSQL limpio con esquema aplicado | `Ana`, correo de prueba, contraseña de prueba | POST registro y consultar hash en PostgreSQL | 201; hash distinto al texto | HTTP 201; hash distinto de la clave | Pasó |
| CP-I02 | RF02 | Autenticar usuario válido | PostgreSQL limpio con esquema aplicado; usuario Ana registrado | credenciales registradas | POST login | 200 con token | Token recibido | Pasó |
| CP-I03 | RF03, RF04 | Crear y leer incidencia persistida | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | VPN caída, alta | POST y GET por ID con token | La lectura conserva datos | GET devuelve «VPN caída» | Pasó |
| CP-I04 | RF07, RF09 | Persistir estado e historial | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencia de CP-I03 | pendiente → en proceso | PUT estado y GET historial | 200; historial registra creación y cambio de estado | HTTP 200; 2 eventos | Pasó |
| CP-I05 | Regla 6 | Prohibir borrado a usuario estándar | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencia de CP-I03 | token usuario | DELETE por ID | HTTP 403; registro permanece | HTTP 403; GET posterior 200 | Pasó |
| CP-I06 | RF01 | Consultar/actualizar el perfil del usuario autenticado | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | Ana registrada | GET y PATCH `/api/perfil` | Devuelve perfil y guarda nombre nuevo | HTTP 200; nombre «Ana María» | Pasó |
| CP-S01 | RNF01, RNF08 | Comprobar salud de API y DB | PostgreSQL limpio con esquema aplicado; API activa | servicio arriba | GET `/health` | HTTP 200 y estado ok | HTTP 200 | Pasó |
| CP-S02 | RF02 | Cerrar sesión e invalidar token | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | token válido | POST logout y repetir petición protegida | 204; luego 401 | 204 y luego 401 | Pasó |
| CP-S03 | RF09 | Consultar actividad reciente | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencia con cambios | incidencia creada/cambiada | GET `/api/actividad` con auth | Devuelve eventos recientes ordenados | HTTP 200; fechas en orden descendente | Pasó |
| CP-S04 | Seguridad / administración | Bloquear administración a usuario | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token sin rol admin | token no admin | GET `/api/admin/usuarios` | HTTP 403 | HTTP 403 | Pasó |
| CP-S05 | RF01 | Evitar duplicidad de correo | PostgreSQL limpio con esquema aplicado; usuario Ana registrado | correo ya registrado | POST registro repetido | HTTP 409 | HTTP 409 | Pasó |
| CP-N01 | Regla 3 | No editar ni asignar incidencia cerrada | Incidencia llevada a `cerrada` en memoria | incidencia cerrada | Editar y asignar | Error exige reabrir | Ambas acciones piden reabrir | Pasó |
| CP-N02 | Seguridad | Rechazar edición por usuario ajeno | Incidencia pendiente en memoria | usuario no creador/responsable | Intentar editar | Error de autorización | Error de autorización | Pasó |
| CP-N03 | RF07 | Rechazar transición inválida | Incidencia pendiente en memoria | pendiente → cerrada | Cambiar estado | Error de transición | «Transición no permitida» | Pasó |
| CP-N04 | RF04 | Consultar ID inexistente | Repositorio simulado (mock) vacío | ID no existente | `GestorIncidencias.obtener` | Incidencia no encontrada | «Incidencia no encontrada» | Pasó |
| CP-L01 | Regla 1 | Probar frontera de longitud de título | Ninguna; prueba aislada en memoria | 150 y 151 caracteres | Construir incidencia con ambos valores | 150 acepta; 151 rechaza | 150 aceptado; 151 rechazado | Pasó |
| CP-L02 | Regla 5 | Verificar frontera de fecha de resolución | Incidencia pendiente en memoria | igual a registro y 1 ms anterior | Cambiar a resuelta | Igual acepta; anterior rechaza | Igual aceptada; 1 ms antes rechazada | Pasó |
| CP-O01 | RNF05 | Verificar reapertura y estado del objeto | Incidencia llevada a `cerrada` en memoria | cerrada → en proceso | Reabrir y editar | Se permite editar y se limpia fecha resolución | Prioridad editada; sin fecha de resolución | Pasó |
| CP-O02 | RNF05 | Evitar mutación parcial ante error | Incidencia pendiente en memoria | título válido y prioridad inválida | Ejecutar editar | Objeto conserva título original | Título original conservado | Pasó |
| CP-O03 | RNF05 | Verificar interacción gestor/repositorio | Repositorio simulado (mock) con una incidencia | repo simulado y usuario admin | Asignar responsable | Dominio cambia y repositorio guarda | Responsable 3; `guardar` invocado 1 vez | Pasó |
| CP-S06 | RF08 | Comprobar filtrado de API | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencias creadas | incidencia alta y filtro alta | GET incidencias?prioridad=alta | Todos los resultados son alta | Todos los resultados son `alta` | Pasó |
| CP-I07 | seguridad/admin | Administrar roles sin permitir auto-degradación | PostgreSQL limpio con esquema aplicado; administrador con token; segundo usuario | dos usuarios; actor admin | GET admin users, cambiar rol ajeno, intentar propio y usar ID inexistente | 200, 200, 400 y 404 respectivamente | 200, 200, 400 y 404 | Pasó |
| CP-I08 | seguridad/admin | Crear y editar usuarios, validar correo duplicado y auto-degradación | PostgreSQL limpio con esquema aplicado; administrador con token | actor admin | POST usuario, PATCH datos/rol, repetir correo y modificar rol propio | 201, 200, 409 y 400 | 201, 200, 409 y 400 | Pasó |
| CP-I09 | seguridad/admin | Desactivar y reactivar conservando trazabilidad | PostgreSQL limpio con esquema aplicado; administrador con token; usuario asignado a una incidencia | usuario asignado con sesión e historial | DELETE usuario, probar sesión/login, consultar incidencia e historial, reactivar | sesión revocada; incidencia e historial preservados; login vuelve a funcionar | Sesión: 401; datos conservados; login final: 200 | Pasó |
| CP-N05 | Perfil | Rechazar nombre vacío | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | nombre espacios | PATCH `/api/perfil` | HTTP 400; perfil sin cambios | HTTP 400; nombre anterior conservado | Pasó |
| CP-N06 | Regla 1 | Rechazar alta HTTP sin título | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | título espacios | POST `/api/incidencias` autenticado | HTTP 400; no se inserta | HTTP 400; mismo número de filas | Pasó |
| CP-S07 | RF02–RF05, RNF01 | Validar el flujo completo desde la interfaz | Ambiente TEST activo (`bash run.sh test`); administrador válido | Clave errónea y correcta; título único | `python3 scripts/prueba_navegadores.py`: acceso, alta, búsqueda, cambio de estado, eliminación y salida | Mensaje claro ante error; cada acción confirma su resultado | Cada acción confirmó su resultado en los 3 motores | Pasó |
| CP-S08 | Usabilidad, manejo de errores | Validar formularios y diseño móvil | Ambiente TEST activo (`bash run.sh test`); administrador válido | Título vacío; pantalla de 390×844 | Mismo script: enviar sin título y recorrer las tres vistas en móvil | El formulario no se envía; no hay desborde horizontal | Envío bloqueado; sin desborde a 390 px | Pasó |
| CP-S09 | Compatibilidad | Comprobar el comportamiento en tres motores | Ambiente TEST activo (`bash run.sh test`); administrador válido | Chromium 148, Firefox 150, WebKit 26.4 | Mismo script, una ejecución por motor | Mismo resultado y sin errores JavaScript | 30/30 comprobaciones | Pasó |
| CP-U09 | RF09 | Registrar en el historial solo lo que cambió | Incidencia pendiente en memoria | Descripción nueva; luego título, prioridad y descripción de 100 caracteres | Ejecutar `editar` dos veces | Un evento por edición con valor anterior y nuevo; textos largos recortados a 80 caracteres | Detalles idénticos a los esperados | Pasó |
| CP-U10 | RF09 | No registrar ediciones sin cambios | Incidencia pendiente en memoria | Mismos datos y edición vacía | Ejecutar `editar` dos veces | Historial sin eventos nuevos | 0 eventos | Pasó |
| CP-U11 | RF05–RF07 | El responsable asignado puede atender | Incidencia pendiente en memoria | Responsable distinto del creador | Asignar como admin y cambiar estado como responsable | Cambio permitido; un usuario estándar no asigna | Estado `en_proceso`; asignación ajena rechazada | Pasó |
| CP-I10 | RF05, RF09 | Auditar la edición de la descripción | PostgreSQL limpio con esquema aplicado; usuario con token | «No enciende» → «Atasco de papel» | PATCH solo con descripción y GET historial | Último evento con ambos valores | `Edición: descripción "No enciende" → "Atasco de papel"` | Pasó |
| CP-N07 | RF08 | Rechazar filtros inexistentes en el dominio | Repositorio simulado (mock) | `foo`, `urgente` | `GestorIncidencias.filtrar` | `ReglaError` | «Estado no válido» y «Prioridad no válida» | Pasó |
| CP-N08 | RF06, Regla 4 | No asignar a un usuario desactivado | PostgreSQL limpio con esquema aplicado; administrador con token | Usuario desactivado y luego reactivado | PUT responsable en ambos momentos | 400 sin cambios; después 204 | 400 y sin responsable; 204 tras reactivar | Pasó |
| CP-N09 | RF08 | Rechazar filtros no válidos por HTTP | PostgreSQL limpio con esquema aplicado; usuario con token | `estado=foo`, `prioridad=urgente`, estado repetido, `responsableId=abc`; filtros vacíos | GET `/api/incidencias` con cada consulta | 400 en los no válidos; 200 en los vacíos | 400 en los cuatro; 200 con datos | Pasó |
| CP-S10 | RF01–RF05, RF09 | Escenario del usuario que reporta | Ambiente activo; cuenta nueva | Cuenta, incidencia y corrección de la descripción | `python3 scripts/prueba_escenarios.py` | Reporta y corrige; no puede asignar, eliminar ni administrar | 4/4 pasos en Chromium | Pasó |
| CP-S11 | RF07, RF08 | Escenario del responsable que atiende | Incidencia asignada en CP-S12 | Filtro por su nombre | Mismo script: filtrar, iniciar atención y resolver | Encuentra su incidencia y la resuelve | 2/2 pasos en Chromium | Pasó |
| CP-S12 | RF06, RF07, RF11 | Escenario del administrador que coordina | Administrador válido; incidencia de CP-S10 | Responsable nuevo | Mismo script: asignar, cerrar, reabrir, desactivar cuentas y eliminar | Cerrada queda bloqueada; al desactivar se revocan sesiones | 5/5 pasos en Chromium | Pasó |

## Rendimiento

La ejecución formal debe usar [listado.jmx](../performance/listado.jmx) y
[performance/run.sh](../performance/run.sh). Casos:

| ID | Requisito | Carga | Duración | Métricas / aceptación | Resultado |
|---|---|---:|---:|---|---|
| CP-P01 | RNF02 | 20 usuarios concurrentes | 180 s | p95 < 2000 ms; reportar throughput y errores | Pasó: p95 listado 25 ms; 19.71 req/s; 0 errores |
| CP-P02 | RNF02 | 20 usuarios | 60 s | Línea base de estrés, p95/throughput/errores | Pasó: p95 18 ms; 19.77 req/s; 0 errores |
| CP-P03 | RNF02 | 40 usuarios | 60 s | Comparar degradación con CP-P02 | Pasó: p95 22 ms; 38.75 req/s; 0 errores |
| CP-P04 | RNF02 | 60 usuarios | 60 s | Identificar punto de degradación | Pasó con advertencia: p95 34 ms; 57.01 req/s; 0 errores; máximo 2290 ms |
| CP-P05 | RNF02 | 20 a 600 usuarios con 1000 incidencias | 20 s por nivel | Encontrar el punto de degradación con `performance/degradacion.mjs` | Pasó: degradación desde 200 usuarios; RNF02 deja de cumplirse en 400 (p95 2466 ms); 0 errores |

Última ejecución local: **01-01-2027**, con 21 pruebas unitarias (100 % de líneas y
ramas en `incidencia.ts` y `gestor.ts`) y 20 de integración aprobadas contra
PostgreSQL 16. CP-S07 a CP-S09 se ejecutaron en los tres motores el 30-12-2026 y se
repitieron en Chromium el 01-01-2027; CP-S10 a CP-S12 se ejecutaron en Chromium.
CP-P01 a CP-P04 se midieron con JMeter 5.6.3 el 28-12-2026;
métricas completas y entorno se encuentran en [informe_tecnico.md](./informe_tecnico.md)
y [informe_tecnico.pdf](./informe_tecnico.pdf).
