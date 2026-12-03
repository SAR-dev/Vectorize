#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${VECTORIZE_COMPOSE_FILE:-$ROOT/docker/compose.single-host.yml}"
ENV_FILE="${VECTORIZE_ENV_FILE:-$ROOT/.env}"
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "$BACKUP_DIR"

read_env() {
  local key="$1"
  if [[ -f "$ENV_FILE" ]]; then
    grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' || true
  fi
}

POSTGRES_USER="${POSTGRES_USER:-$(read_env POSTGRES_USER)}"
POSTGRES_USER="${POSTGRES_USER:-app}"
POSTGRES_DB="${POSTGRES_DB:-$(read_env POSTGRES_DB)}"
POSTGRES_DB="${POSTGRES_DB:-app}"

echo "Backing up PostgreSQL to $BACKUP_DIR/db-$STAMP.sql.gz"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" | gzip > "$BACKUP_DIR/db-$STAMP.sql.gz"

echo "Backing up the files volume to $BACKUP_DIR/files-$STAMP.tgz"
docker run --rm \
  -v vectorize-files:/data:ro \
  -v "$BACKUP_DIR":/backup \
  alpine:3.20 \
  tar czf "/backup/files-$STAMP.tgz" -C /data .

echo "Backup complete:"
echo "  $BACKUP_DIR/db-$STAMP.sql.gz"
echo "  $BACKUP_DIR/files-$STAMP.tgz"
