#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

mode=${1:-smoke}
case "$mode" in smoke|load|stress|all) ;; *) echo "Uso: $0 [smoke|load|stress|all]" >&2; exit 2;; esac
command -v jmeter >/dev/null || { echo "ERROR: instale Apache JMeter antes de ejecutar este escenario" >&2; exit 2; }
[ -f envs/dev.env ] || { echo "ERROR: ejecute bash setup.sh primero" >&2; exit 2; }

admin_email=$(sed -n 's/^ADMIN_EMAIL=//p' envs/dev.env | head -n 1)
admin_password=$(sed -n 's/^ADMIN_PASSWORD=//p' envs/dev.env | head -n 1)
api_port=$(sed -n 's/^API_PORT=//p' envs/dev.env | head -n 1)
[ -n "$admin_email" ] && [ -n "$admin_password" ] && [ -n "$api_port" ] || {
  echo "ERROR: faltan credenciales de prueba en envs/dev.env" >&2; exit 2;
}

cred_file=$(mktemp "${TMPDIR:-/tmp}/incidentflow-jmeter.XXXXXX")
trap 'rm -f "$cred_file"' EXIT
printf '"%s","%s"\n' "$admin_email" "$admin_password" > "$cred_file"
out="$root/docs/performance/results"
mkdir -p "$out"

run_test() {
  local name=$1 users=$2 duration=$3 ramp=$4
  [ ! -e "$out/$name" ] || name="$name-$(date '+%Y%m%d-%H%M%S')"
  local report="$out/$name"
  mkdir -p "$report"
  jmeter -n -t "$root/performance/listado.jmx" \
    -Jhost=127.0.0.1 -Jport="$api_port" \
    -JcredentialsFile="$cred_file" \
    -Jusers="$users" -Jduration="$duration" -Jramp="$ramp" \
    -l "$report/$name.jtl" -e -o "$report/html" \
    -j "$report/jmeter.log"
  echo "Reporte generado: docs/performance/results/$name/html/index.html"
}

case "$mode" in
  smoke) run_test smoke 2 5 1 ;;
  load) run_test carga-20-usuarios-180s 20 180 1 ;;
  stress)
    run_test estres-20-usuarios 20 60 1
    run_test estres-40-usuarios 40 60 1
    run_test estres-60-usuarios 60 60 1
    ;;
  all)
    run_test carga-20-usuarios-180s 20 180 1
    run_test estres-20-usuarios 20 60 1
    run_test estres-40-usuarios 40 60 1
    run_test estres-60-usuarios 60 60 1
    ;;
esac
