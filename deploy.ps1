Write-Host "Creating network golo-network..." -ForegroundColor Cyan
docker network create golo-network 2>$null

Write-Host "Starting infrastructure (Kafka, Redis, MongoDB, Zookeeper)..." -ForegroundColor Cyan
docker compose -f docker-compose.infra.yml up -d

Write-Host "Building application containers..." -ForegroundColor Cyan
docker compose -f docker-compose.app.yml build

Write-Host "Starting application microservices..." -ForegroundColor Cyan
docker compose -f docker-compose.app.yml up -d

Write-Host "Deployment complete! Verify services with: docker ps" -ForegroundColor Green
Write-Host "- Gateway: http://localhost:3000"
Write-Host "- Kafka UI: http://localhost:8080"
Write-Host "- Mongo Express: http://localhost:8081"
