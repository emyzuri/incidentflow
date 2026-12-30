#!/usr/bin/env bash
# Uso: scripts/simular_fallo.sh [dev|test]  (con el ambiente levantado)
set -euo pipefail
cd "$(dirname "$0")/.."
a=${1:-dev}; [[ $a =~ ^(dev|test)$ ]] || { echo "Solo dev o test" >&2; exit 1; }
puerto=$(grep ^API_PORT envs/$a.env | cut -d= -f2)
dc=(docker compose -p incidentflow-$a --env-file envs/$a.env -f compose.yaml)
estado() { curl -s -o /dev/null -m 10 -w '%{http_code}' http://127.0.0.1:$puerto/health || true; }
marca_tiempo() { date '+%Y-%m-%dT%H:%M:%S%z'; }
echo "$(marca_tiempo) antes: $(estado)"
"${dc[@]}" stop db
echo "$(marca_tiempo) fallo detectado: $(estado)"
"${dc[@]}" logs --tail=15 api
"${dc[@]}" start db
for _ in $(seq 30); do [ "$(estado)" = 200 ] && { echo "$(marca_tiempo) recuperado: 200"; exit 0; }; sleep 2; done
echo "No se recuperó" >&2; exit 1
