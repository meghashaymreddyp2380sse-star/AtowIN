#!/usr/bin/env bash
set -euo pipefail
net="baseline-$GITHUB_RUN_ID"
db="db-$GITHUB_RUN_ID"
api="api-$GITHUB_RUN_ID"
docker network create --internal "$net"
trap 'docker rm -fv "$api" "$db" >/dev/null; docker network rm "$net" >/dev/null' EXIT
docker run -d --name "$db" --network "$net" --network-alias db -e POSTGRES_HOST_AUTH_METHOD=trust postgis/postgis:16-3.5
for i in {1..60}; do
  if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres; then break; fi
  sleep 1
done
docker exec "$db" createdb -U postgres -T template0 baseline
cat tests/load/bootstrap.sql supabase/migrations/202612130001_initial_schema.sql supabase/migrations/202612130009_chennai_demo_tow_pricing.sql | docker exec -i "$db" psql -X -v ON_ERROR_STOP=1 -U postgres baseline
docker run -d --name "$api" --network "$net" --network-alias pricing -e PGRST_DB_URI=postgres://postgres@db:5432/baseline -e PGRST_DB_ANON_ROLE=authenticated postgrest/postgrest:v12.2.12
mkdir -p load-results
docker run --rm --user "$(id -u):$(id -g)" --network "$net" -v "$PWD/tests/load/scripts:/scripts:ro" -v "$PWD/load-results:/out" grafana/k6:1.3.0 run --summary-export=/out/metrics.json /scripts/baseline.js
