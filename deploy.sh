#!/bin/bash
echo "Creating network golo-network..."
docker network create golo-network 2>/dev/null || true

echo "Starting infrastructure (Kafka, Redis, MongoDB, Zookeeper)..."
docker compose -f docker-compose.infra.yml up -d

echo "Building application containers..."
docker compose -f docker-compose.app.yml build

echo "Starting application microservices..."
docker compose -f docker-compose.app.yml up -d

echo "Deployment complete! Verify services with: docker ps"
echo "- Gateway: http://localhost:3000"
echo "- Kafka UI: http://localhost:8080"
echo "- Mongo Express: http://localhost:8081"
