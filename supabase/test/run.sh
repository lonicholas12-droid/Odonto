#!/usr/bin/env bash
# Prueba schema.sql en un Postgres local desechable: bash supabase/test/run.sh
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd); TMP=$(mktemp -d)
PG=/usr/lib/postgresql/16/bin
chown -R postgres "$TMP" 2>/dev/null || true
run(){ if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "$PG/initdb -D $TMP/db -A trust -U postgres >/dev/null"
run "$PG/pg_ctl -D $TMP/db -o '-k $TMP -p 54329 -c listen_addresses=' -l $TMP/log start -w >/dev/null"
trap 'run "$PG/pg_ctl -D $TMP/db stop -m fast >/dev/null"; rm -rf "$TMP"' EXIT
P="psql -h $TMP -p 54329 -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "create database t" >/dev/null
$P -d t -f "$DIR/mock-supabase.sql" >/dev/null
$P -d t -f "$DIR/../schema.sql" >/dev/null
$P -d t -f "$DIR/tests.sql"
