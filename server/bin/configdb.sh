#!/bin/bash
# Creates the CPMS tables. Run from the server/ folder:  ./bin/configdb.sh
# Reads DB_USER, DB_NAME and DB_PASSWORD from server/.env (or the environment).
set -e

if [ -f .env ]; then
  set -a; . ./.env; set +a
fi

export PGPASSWORD="${DB_PASSWORD:?Set DB_PASSWORD in server/.env}"

echo "Starting database configuration..."
psql -h "${DB_HOST:-localhost}" -U "${DB_USER:-cpms_user}" "${DB_NAME:-cpmsdb}" < ./bin/sql/database.sql
echo "Finished database configuration!"
