# Matriz de casos de prueba

**Convención de estado:** “Pasó” solo significa que el caso está asociado a una
prueba automatizada que pasó en una ejecución local registrada. “Pendiente” indica
que el procedimiento está diseñado, pero no se obtuvo resultado. Consultar el
resultado de la ejecución actual antes de presentar la matriz.

Esta matriz contiene 41 casos: 8 unitarios, 9 de integración, 9 de sistema/
funcionales, 8 negativos o de valores límite, 3 orientados a objetos y 4 de
rendimiento. Supera los mínimos funcionales de 25 casos definidos en la guía.

| ID | Req. | Objetivo | Precondiciones | Datos de entrada | Procedimiento | Resultado esperado | Resultado obtenido / estado |
|---|---|---|---|---|---|---|---|
| CP-U01 | RF03, RF07 | Crear incidencia con datos válidos | Ninguna; prueba aislada en memoria | título `Fallo de red`, prioridad `alta` | Construir `Incidencia` | Inicia pendiente | Pasó: test unitario local |
| CP-U02 | RF03 | Rechazar título vacío | Ninguna; prueba aislada en memoria | título espacios | Construir `Incidencia` | `ReglaError` | Pasó: test unitario local |
| CP-U03 | RF03 | Rechazar prioridad fuera del dominio | Ninguna; prueba aislada en memoria | `urgente` | Construir `Incidencia` | `ReglaError` | Pasó: test unitario local |
| CP-U04 | RF05, RF07, RF09 | Cambiar estado válido y guardar cambio en objeto | Incidencia pendiente en memoria | pendiente → en proceso | Ejecutar `cambiarEstado` | Estado e historial se actualizan | Pasó: test unitario local |
| CP-U05 | RF06 | Rechazar asignación a usuario inexistente | Repositorio simulado (mock) con una incidencia | ID no registrado | `GestorIncidencias.asignar` con repo simulado | Error y no guarda | Pasó: test unitario local |
| CP-U06 | Regla 6 | Restringir eliminación a admin | Repositorio simulado (mock) con una incidencia | actor usuario | `GestorIncidencias.eliminar` | Usuario recibe error; admin puede eliminar | Pasó: test unitario local |
| CP-U07 | RF08 | Filtrar por estado, prioridad y responsable | Repositorio simulado (mock) con una incidencia | filtros coincidentes/no coincidentes | `GestorIncidencias.filtrar` | Solo devuelve coincidencias | Pasó: test unitario local |
| CP-U08 | RF10 | Calcular estadísticas | Repositorio simulado (mock) con una incidencia | incidencia pendiente/alta | `GestorIncidencias.indicadores` | Total y contadores consistentes | Pasó: test unitario local |
| CP-I01 | RF01, RNF03 | Registrar y persistir usuario con hash | PostgreSQL limpio con esquema aplicado | `Ana`, correo de prueba, contraseña de prueba | POST registro y consultar hash en PostgreSQL | 201; hash distinto al texto | Pasó en `bash test.sh` |
| CP-I02 | RF02 | Autenticar usuario válido | PostgreSQL limpio con esquema aplicado; usuario Ana registrado | credenciales registradas | POST login | 200 con token | Pasó en `bash test.sh` |
| CP-I03 | RF03, RF04 | Crear y leer incidencia persistida | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | VPN caída, alta | POST y GET por ID con token | La lectura conserva datos | Pasó en `bash test.sh` |
| CP-I04 | RF07, RF09 | Persistir estado e historial | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencia de CP-I03 | pendiente → en proceso | PUT estado y GET historial | 200; historial registra creación y cambio de estado | Pasó en `bash test.sh` |
| CP-I05 | Regla 6 | Prohibir borrado a usuario estándar | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencia de CP-I03 | token usuario | DELETE por ID | HTTP 403; registro permanece | Pasó en `bash test.sh` |
| CP-I06 | RF01 | Consultar/actualizar el perfil del usuario autenticado | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | Ana registrada | GET y PATCH `/api/perfil` | Devuelve perfil y guarda nombre nuevo | Pasó en `bash test.sh` |
| CP-S01 | RNF01, RNF08 | Comprobar salud de API y DB | PostgreSQL limpio con esquema aplicado; API activa | servicio arriba | GET `/health` | HTTP 200 y estado ok | Pasó en `bash test.sh` |
| CP-S02 | RF02 | Cerrar sesión e invalidar token | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | token válido | POST logout y repetir petición protegida | 204; luego 401 | Pasó en `bash test.sh` |
| CP-S03 | RF09 | Consultar actividad reciente | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencia con cambios | incidencia creada/cambiada | GET `/api/actividad` con auth | Devuelve eventos recientes ordenados | Pasó en `bash test.sh` |
| CP-S04 | Seguridad / administración | Bloquear administración a usuario | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token sin rol admin | token no admin | GET `/api/admin/usuarios` | HTTP 403 | Pasó en `bash test.sh` |
| CP-S05 | RF01 | Evitar duplicidad de correo | PostgreSQL limpio con esquema aplicado; usuario Ana registrado | correo ya registrado | POST registro repetido | HTTP 409 | Pasó en `bash test.sh` |
| CP-N01 | Regla 3 | No editar ni asignar incidencia cerrada | Incidencia llevada a `cerrada` en memoria | incidencia cerrada | Editar y asignar | Error exige reabrir | Pasó: test unitario local |
| CP-N02 | Seguridad | Rechazar edición por usuario ajeno | Incidencia pendiente en memoria | usuario no creador/responsable | Intentar editar | Error de autorización | Pasó: test unitario local |
| CP-N03 | RF07 | Rechazar transición inválida | Incidencia pendiente en memoria | pendiente → cerrada | Cambiar estado | Error de transición | Pasó: test unitario local |
| CP-N04 | RF04 | Consultar ID inexistente | Repositorio simulado (mock) vacío | ID no existente | `GestorIncidencias.obtener` | Incidencia no encontrada | Pasó: test unitario local |
| CP-L01 | Regla 1 | Probar frontera de longitud de título | Ninguna; prueba aislada en memoria | 150 y 151 caracteres | Construir incidencia con ambos valores | 150 acepta; 151 rechaza | Pasó: test unitario local |
| CP-L02 | Regla 5 | Verificar frontera de fecha de resolución | Incidencia pendiente en memoria | igual a registro y 1 ms anterior | Cambiar a resuelta | Igual acepta; anterior rechaza | Pasó: test unitario local |
| CP-O01 | RNF05 | Verificar reapertura y estado del objeto | Incidencia llevada a `cerrada` en memoria | cerrada → en proceso | Reabrir y editar | Se permite editar y se limpia fecha resolución | Pasó: test unitario local |
| CP-O02 | RNF05 | Evitar mutación parcial ante error | Incidencia pendiente en memoria | título válido y prioridad inválida | Ejecutar editar | Objeto conserva título original | Pasó: test unitario local |
| CP-O03 | RNF05 | Verificar interacción gestor/repositorio | Repositorio simulado (mock) con una incidencia | repo simulado y usuario admin | Asignar responsable | Dominio cambia y repositorio guarda | Pasó: test unitario local |
| CP-S06 | RF08 | Comprobar filtrado de API | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token; incidencias creadas | incidencia alta y filtro alta | GET incidencias?prioridad=alta | Todos los resultados son alta | Pasó en `bash test.sh` |
| CP-I07 | seguridad/admin | Administrar roles sin permitir auto-degradación | PostgreSQL limpio con esquema aplicado; administrador con token; segundo usuario | dos usuarios; actor admin | GET admin users, cambiar rol ajeno, intentar propio y usar ID inexistente | 200, 200, 400 y 404 respectivamente | Pasó en `bash test.sh` |
| CP-I08 | seguridad/admin | Crear y editar usuarios, validar correo duplicado y auto-degradación | PostgreSQL limpio con esquema aplicado; administrador con token | actor admin | POST usuario, PATCH datos/rol, repetir correo y modificar rol propio | 201, 200, 409 y 400 | Pasó en `bash test.sh` |
| CP-I09 | seguridad/admin | Desactivar y reactivar conservando trazabilidad | PostgreSQL limpio con esquema aplicado; administrador con token; usuario asignado a una incidencia | usuario asignado con sesión e historial | DELETE usuario, probar sesión/login, consultar incidencia e historial, reactivar | sesión revocada; incidencia e historial preservados; login vuelve a funcionar | Pasó en `bash test.sh` |
| CP-N05 | Perfil | Rechazar nombre vacío | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | nombre espacios | PATCH `/api/perfil` | HTTP 400; perfil sin cambios | Pasó en `bash test.sh` |
| CP-N06 | Regla 1 | Rechazar alta HTTP sin título | PostgreSQL limpio con esquema aplicado; usuario Ana registrado y con token | título espacios | POST `/api/incidencias` autenticado | HTTP 400; no se inserta | Pasó en `bash test.sh` |
| CP-S07 | RF02–RF05, RNF01 | Validar el flujo completo desde la interfaz | Ambiente TEST activo (`bash run.sh test`); administrador válido | Clave errónea y correcta; título único | `python3 scripts/prueba_navegadores.py`: acceso, alta, búsqueda, cambio de estado, eliminación y salida | Mensaje claro ante error; cada acción confirma su resultado | Pasó en Chromium, Firefox y WebKit |
| CP-S08 | Usabilidad, manejo de errores | Validar formularios y diseño móvil | Ambiente TEST activo (`bash run.sh test`); administrador válido | Título vacío; pantalla de 390×844 | Mismo script: enviar sin título y recorrer las tres vistas en móvil | El formulario no se envía; no hay desborde horizontal | Pasó en Chromium, Firefox y WebKit |
| CP-S09 | Compatibilidad | Comprobar el comportamiento en tres motores | Ambiente TEST activo (`bash run.sh test`); administrador válido | Chromium 148, Firefox 150, WebKit 26.4 | Mismo script, una ejecución por motor | Mismo resultado y sin errores JavaScript | Pasó: 30/30 comprobaciones |

## Rendimiento

La ejecución formal debe usar [listado.jmx](../performance/listado.jmx) y
[performance/run.sh](../performance/run.sh). Casos:

| ID | Requisito | Carga | Duración | Métricas / aceptación | Resultado |
|---|---|---:|---:|---|---|
| CP-P01 | RNF02 | 20 usuarios concurrentes | 180 s | p95 < 2000 ms; reportar throughput y errores | Pasó: p95 listado 25 ms; 19.71 req/s; 0 errores |
| CP-P02 | RNF02 | 20 usuarios | 60 s | Línea base de estrés, p95/throughput/errores | Pasó: p95 18 ms; 19.77 req/s; 0 errores |
| CP-P03 | RNF02 | 40 usuarios | 60 s | Comparar degradación con CP-P02 | Pasó: p95 22 ms; 38.75 req/s; 0 errores |
| CP-P04 | RNF02 | 60 usuarios | 60 s | Identificar punto de degradación | Pasó con advertencia: p95 34 ms; 57.01 req/s; 0 errores; máximo 2290 ms |

La última ejecución local fue el **30-12-2026**: 17 pruebas unitarias (100 % cobertura
de líneas en `incidencia.ts` y `gestor.ts`) y 17 de integración aprobadas contra
PostgreSQL real. El test de carga/estrés se ejecutó localmente con JMeter 5.6.3;
métricas completas y entorno se encuentran en [informe_tecnico.md](./informe_tecnico.md)
y [informe_tecnico.pdf](./informe_tecnico.pdf).
