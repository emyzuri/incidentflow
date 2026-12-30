#!/usr/bin/env bash
# Uso: ./run.sh [dev|test|prod] [up|down|logs|ps]
set -euo pipefail
cd "$(dirname "$0")"
a=${1:-dev}; accion=${2:-up}
[[ $a =~ ^(dev|test|prod)$ ]] || { echo "Ambiente no válido: $a" >&2; exit 1; }
command -v docker >/dev/null || { echo "ERROR: Docker no está instalado" >&2; exit 2; }
[ -f envs/$a.env ] || { echo "ERROR: ejecute ./setup.sh primero" >&2; exit 3; }
f=(-f compose.yaml); [ $a = dev ] && f+=(-f compose.dev.yaml)
dc=(docker compose -p incidentflow-$a --env-file envs/$a.env "${f[@]}")
case $accion in
  up)
    "${dc[@]}" up -d --build --wait
    puerto_web=${WEB_PORT:-$(grep '^WEB_PORT=' "envs/$a.env" | cut -d= -f2)}
    echo "$a listo: http://localhost:$puerto_web"
    ;;
  down) "${dc[@]}" down;;
  logs) "${dc[@]}" logs --tail=100;;
  ps) "${dc[@]}" ps;;
  *) echo "Acción no válida: $accion" >&2; exit 1;;
esac
