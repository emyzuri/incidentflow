#!/usr/bin/env bash
# Uso: ./test.sh   (con TEST_DATABASE_URL usa esa base y BORRA su esquema; si no, crea una temporal con Docker)
set -euo pipefail
cd "$(dirname "$0")"
url=${TEST_DATABASE_URL:-}
if [ -z "$url" ]; then
  command -v docker >/dev/null || { echo "ERROR: defina TEST_DATABASE_URL o instale Docker" >&2; exit 2; }
  id=$(docker run -d --rm -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:55432:5432 postgres:16-alpine)
  trap 'docker stop "$id" >/dev/null' EXIT
  listo=0
  for _ in $(seq 30); do docker exec "$id" pg_isready -h 127.0.0.1 -U postgres >/dev/null && { listo=1; break; }; sleep 1; done
  [ $listo = 1 ] || { echo "ERROR: PostgreSQL no arrancó" >&2; exit 3; }
  url=postgres://postgres@127.0.0.1:55432/postgres
fi
echo "Análisis estático"; (cd backend && npm run build); (cd frontend && npm run build)
echo "Pruebas unitarias"; (cd backend && npm test)
echo "Pruebas de integración"; (cd backend && DATABASE_URL="$url" npm run test:int)
echo "Todo correcto"
