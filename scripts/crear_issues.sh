#!/usr/bin/env bash
# Uso: bash scripts/crear_issues.sh   (requiere GitHub CLI: brew install gh && gh auth login)
# Registra defectos, riesgos y tareas en GitHub Issues. Se puede repetir: omite los títulos que ya existen.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v gh >/dev/null || { echo "ERROR: instale GitHub CLI (brew install gh)" >&2; exit 2; }
gh auth status >/dev/null 2>&1 || { echo "ERROR: ejecute gh auth login" >&2; exit 3; }
existentes=$(gh issue list --state all --limit 500 --json title --jq '.[].title')

etiqueta() { gh label create "$1" --color "$2" --description "$3" --force >/dev/null; }
etiqueta defecto d73a4a "Comportamiento incorrecto confirmado"
etiqueta riesgo fbca04 "Riesgo técnico o de seguridad"
etiqueta tarea 0e8a16 "Trabajo del backlog"
etiqueta devops 1d76db "Docker, scripts y CI/CD"
etiqueta v-v 5319e7 "Verificación y validación"

# issue <título> <etiquetas> <cuerpo> [comentario de cierre]
issue() {
  if grep -qxF -- "$1" <<<"$existentes"; then echo "Ya existe: $1"; return; fi
  local url
  url=$(gh issue create --title "$1" --label "$2" --body "$3")
  echo "Creado: $url"
  if [ -n "${4:-}" ]; then gh issue close "$url" --comment "$4" >/dev/null; echo "  cerrado con su evidencia"; fi
}
nota="_Registrado al cierre del proyecto a partir de docs/registro_defectos.md._"

issue "DF-001: conflicto del puerto 5432 al levantar DEV" "defecto,devops" \
"**Pasos:** con otro PostgreSQL en el puerto 5432, ejecutar \`bash run.sh dev\`.
**Esperado:** el ambiente inicia. **Obtenido:** Docker rechaza el puerto.
$nota" "Resuelto con la variable DB_HOST_PORT en compose.dev.yaml."

issue "DF-002: la vista Usuarios muestra también la tabla de incidencias" "defecto" \
"**Pasos:** entrar como administrador y abrir **Usuarios**.
**Esperado:** solo la tabla de usuarios. **Obtenido:** aparece debajo la tabla de incidencias.
$nota" "Resuelto en 4799897. Lo comprueba scripts/prueba_navegadores.py (menú Usuarios)."

issue "DF-003: Actividad reciente muestra el ID del responsable" "defecto" \
"**Pasos:** asignar un responsable y volver a **Resumen**.
**Esperado:** nombre del responsable. **Obtenido:** \`Responsable: 2\`.
$nota" "Resuelto en 4799897. Evidencia: docs/capturas/resumen_escritorio.png."

issue "DF-004: la base de datos no vuelve a iniciar tras reiniciar Docker" "defecto,devops" \
"**Pasos:** levantar un ambiente y reiniciar Docker Desktop.
**Esperado:** los tres servicios se recuperan. **Obtenido:** \`db\` queda detenida y \`api\` se reinicia en bucle.
**Requerimiento:** RNF01.
$nota" "Resuelto en 0338ee8 con restart: unless-stopped en el servicio db."

issue "DF-005: el pipeline falla por archivos jmeter.log versionados" "defecto,devops" \
"**Pasos:** subir el commit 1e138ac.
**Esperado:** 5 jobs correctos. **Obtenido:** falla el job Calidad, CRLF y Build.
**Ejecución:** https://github.com/emyzuri/incidentflow/actions/runs/52865957548
$nota" "Resuelto en 664608c: se dejaron de versionar los seis archivos."

issue "DF-006: el historial no refleja los cambios de descripción" "defecto" \
"**Pasos:** editar solo la descripción de una incidencia y abrir su historial.
**Esperado:** valor anterior y nuevo. **Obtenido:** \`\"VPN\" (alta) → \"VPN\" (alta)\`.
**Requerimiento:** RF09.
$nota" "Resuelto: el historial registra solo los campos modificados. Pruebas CP-U09, CP-U10 y CP-I10."

issue "DF-007: la API permite asignar incidencias a un usuario desactivado" "defecto" \
"**Pasos:** desactivar un usuario y enviar PUT /api/incidencias/:id/responsable con su ID.
**Esperado:** HTTP 400. **Obtenido:** HTTP 204.
**Requerimiento:** RF06.
$nota" "Resuelto: el responsable debe estar activo. Prueba CP-N08."

issue "DF-008: los filtros no válidos devuelven una lista vacía" "defecto" \
"**Pasos:** GET /api/incidencias?estado=foo.
**Esperado:** HTTP 400. **Obtenido:** HTTP 200 con lista vacía.
**Requerimiento:** RF08.
$nota" "Resuelto: se validan estado y prioridad. Pruebas CP-N07 y CP-N09."

issue "RT-001: actualizar vitest por alertas en dependencias de desarrollo" "riesgo,v-v" \
"\`npm audit\` informa 7 alertas en el backend (5 moderadas y 2 críticas, por tinypool, glob y minimatch).
Solo afectan a herramientas de prueba: producción tiene 0 alertas.

- [ ] Actualizar vitest y @vitest/coverage-v8 a una versión mayor corregida
- [ ] Repetir las pruebas unitarias y de integración"

issue "RT-005: secretos de los ambientes en el historial del commit inicial" "riesgo" \
"El commit 705c22b incluyó envs/*.env. Los archivos ya no se versionan y el CI lo impide.

- [x] Rotar contraseñas y claves JWT de dev, test y prod en el equipo de desarrollo
- [ ] Regenerar los .env en los equipos de los demás integrantes
- [ ] Decidir si se reescribe el historial"

issue "Limitar intentos de inicio de sesión" "tarea" \
"Mejora de seguridad propuesta en el informe: limitar peticiones a \`/api/login\`.

- [ ] Responder 429 al superar el límite
- [ ] Añadir una prueba de integración"

issue "Paginar el listado de incidencias en el servidor" "tarea" \
"\`GET /api/incidencias\` devuelve todos los registros (unos 194 KB con 1000 incidencias). La paginación actual es solo visual.

- [ ] Parámetros de página y tamaño en la API
- [ ] Repetir la medición con JMeter"

issue "Preparar y ensayar la defensa grupal" "tarea" \
"Guía: docs/guion_defensa.md. Participan los cuatro integrantes.

- [ ] Revisar el reparto de tiempos
- [ ] Ensayo completo de 20 minutos
- [ ] Probar la demostración en el equipo que se usará"

echo "Listo. Revise la pestaña Issues del repositorio."
