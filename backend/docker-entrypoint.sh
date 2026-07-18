#!/bin/sh
set -e

echo "Applying database migrations..."
npx prisma migrate deploy

if [ "${RUN_SEED:-true}" = "true" ]; then
  echo "Running database seed..."
  npx tsx prisma/seed.ts
fi

echo "Starting EMS API on port ${PORT:-4000}..."
exec node dist/server.js
