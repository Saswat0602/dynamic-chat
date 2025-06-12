#!/usr/bin/env bash

set -e

host="$1"
shift
cmd="$@"

# Check if required command is provided
if [ -z "$host" ] || [ -z "$cmd" ]; then
  echo "Usage: ./wait-for.sh <host> <command...>"
  exit 1
fi

# Wait for Postgres to be ready
until pg_isready -h "$host" -p 5432 > /dev/null 2>&1; do
  echo "⏳ Waiting for Postgres at $host:5432..."
  sleep 1
done

echo "✅ Postgres is ready! Executing command: $cmd"
exec $cmd
