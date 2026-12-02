#!/bin/sh
# Runs once, when the Postgres data volume is empty: a separate database and user for Umami.
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
	-v umami_password="$UMAMI_DB_PASSWORD" <<'SQL'
CREATE USER umami WITH PASSWORD :'umami_password';
CREATE DATABASE umami OWNER umami;
SQL
