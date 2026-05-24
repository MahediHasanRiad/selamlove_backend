#!/bin/sh
set -e

echo "──────────────────────────────────────"
echo "  alioorow API — startup"
echo "──────────────────────────────────────"

# 1. Run Prisma migrations
echo "[1/3] Running database migrations..."

pnpm run prisma:deploy

# 2. Optionally seed the database
if [ "$RUN_SEED" = "true" ]; then
  echo "[2/3] Seeding database..."
  node ./build/src/seeds.js                 # ✅ keep if rootDir="."
  echo "      Seeding complete."
else
  echo "[2/3] Skipping seed (RUN_SEED != true)"
fi

# 3. Start the application
echo "[3/3] Starting application..."
exec node ./build/src/bootstrap.js
