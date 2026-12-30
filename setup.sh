#!/usr/bin/env bash
# Uso: ./setup.sh   (verifica herramientas, crea secretos por ambiente e instala dependencias)
set -euo pipefail
cd "$(dirname "$0")"
for c in node npm openssl; do command -v $c >/dev/null || { echo "ERROR: falta $c" >&2; exit 2; }; done
command -v docker >/dev/null || echo "AVISO: sin Docker no funcionará run.sh"
for a in dev test prod; do
  [ -f envs/$a.env ] && { echo "envs/$a.env ya existe"; continue; }
  sed -e "s/^DB_PASSWORD=.*/DB_PASSWORD=$(openssl rand -hex 16)/" \
      -e "s/^JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 32)/" \
      -e "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$(openssl rand -hex 8)/" envs/$a.env.example > envs/$a.env
  echo "Creado envs/$a.env"
done
(cd backend && npm ci) && (cd frontend && npm ci)
echo "Ambiente preparado"
