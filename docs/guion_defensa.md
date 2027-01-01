# Guion de defensa (20 minutos)

El reparto es una propuesta según los roles del equipo. Ajústenlo después del primer ensayo.

## Antes de empezar

1. Iniciar Docker Desktop y levantar los ambientes:
   ```bash
   DB_HOST_PORT=5433 bash run.sh dev
   bash run.sh test
   WEB_PORT=8082 bash run.sh prod
   ```
2. Abrir <http://localhost:8080> e iniciar sesión. La contraseña está en `envs/dev.env`.
3. Abrir en el navegador: GitHub Actions, Issues y el reporte `docs/performance/results/carga-20-usuarios-180s/html/index.html`.
4. Tener a mano `docs/informe_tecnico.pdf` por si falla la demostración.

## Reparto

| Tiempo | Parte | Expone | Qué mostrar |
|---|---|---|---|
| 0–3 min | Problema y arquitectura | Emily | Problema de TechSolutions, tres servicios y recorrido: Resumen, Incidencias y Usuarios |
| 3–6 min | Backend y seguridad | Alejandro | Clases `Incidencia` y `GestorIncidencias`, permisos, bcrypt y cierre de sesión |
| 6–9 min | DevOps | Danny | `bash run.sh dev ps`, los 5 jobs en Actions y `bash scripts/simular_fallo.sh dev` |
| 9–13 min | Pruebas | Mateo | `bash test.sh`, cobertura, matriz de casos y registro de defectos |
| 13–15 min | Rendimiento | Danny | Reporte JMeter: carga, estrés y volumen |
| 15–17 min | Resultados y conclusiones | Emily y Mateo | Cumplimiento, limitaciones y mejoras |
| 17–20 min | Preguntas | Todos | — |

`bash test.sh` descarga la imagen de PostgreSQL la primera vez: ejecútenlo antes de la defensa.

## Preguntas probables

**¿Por qué un monolito modular y no microservicios?**
El dominio es pequeño y lo mantiene un equipo de cuatro personas. Hay servicios separados (`web`, `api` y `db`) sin el costo de coordinar varios backends.

**¿Por qué Kanban?**
Código, pruebas e infraestructura avanzan en paralelo y sin iteraciones de duración fija. Limitar el trabajo en curso evita dar por terminado algo sin evidencia.

**¿Qué demuestra el 100 % de cobertura?**
Que se ejecutó cada línea de `incidencia.ts` y `gestor.ts`, no de todo el sistema ni que no haya errores. DF-002 y DF-003 aparecieron al revisar la interfaz, y DF-006 a DF-008 al probar casos que la suite no cubría.

**¿La carga de 20 usuarios es representativa?**
Sí para un equipo de soporte pequeño. Cada usuario virtual consulta cerca de una vez por segundo, más rápido que una persona. Además se midió con 1000 incidencias: p95 de 33 ms.

**¿Cuál es el punto de degradación?**
Con JMeter no se alcanzó: a 60 usuarios el p95 es de 34 ms y los picos vienen de los inicios de sesión simultáneos. En una prueba aparte con 1000 incidencias, la API se satura cerca de 180 consultas por segundo: el p95 pasa de 12 ms con 150 usuarios a 179 ms con 200, y con 400 llega a 2466 ms y deja de cumplir RNF02. No hubo errores. La mejora es paginar el listado.

**¿Qué estrategia de integración usaron?**
Ascendente: primero el dominio aislado con un repositorio simulado, luego la API con PostgreSQL real y al final los contenedores completos.

**¿Cómo detectan y recuperan una caída?**
`/health` consulta la base de datos y responde 503 si falla. Al volver la base, la API se reconecta sola y responde 200.

**¿Qué pasó con las contraseñas del primer commit?**
Se versionaron por error. Se retiraron, se rotaron y el pipeline ahora rechaza cualquier `.env`.
