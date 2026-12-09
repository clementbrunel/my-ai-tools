#!/usr/bin/env bash
# Construit les images backend et frontend et les pousse sur le registre Docker privé.
# Usage : REGISTRY=nas.local:5000 ./build-and-push.sh [tag]
set -euo pipefail
cd "$(dirname "$0")"

REGISTRY="${REGISTRY:?Set REGISTRY env var to your private Docker registry}"
TAG="${1:-latest}"

echo "==> Building backend..."
docker build -t "$REGISTRY/wow-companion-backend:$TAG" -t "$REGISTRY/wow-companion-backend:latest" ./backend

echo "==> Building frontend..."
docker build -t "$REGISTRY/wow-companion-frontend:$TAG" -t "$REGISTRY/wow-companion-frontend:latest" ./frontend

echo "==> Pushing to registry..."
docker push "$REGISTRY/wow-companion-backend:$TAG"
docker push "$REGISTRY/wow-companion-backend:latest"
docker push "$REGISTRY/wow-companion-frontend:$TAG"
docker push "$REGISTRY/wow-companion-frontend:latest"

echo "==> Done. Deploy on production host with:"
echo "    docker compose -f docker-compose.prod.yml pull && docker compose -f docker-compose.prod.yml up -d"
