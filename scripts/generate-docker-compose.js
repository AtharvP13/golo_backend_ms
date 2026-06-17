const fs = require('fs');
const path = require('path');

const services = [
  'gateway', 'auth-service', 'users-service', 'merchant-service',
  'catalog-service', 'orders-service', 'payments-service', 'reviews-service',
  'promotions-service', 'communications-service', 'audit-logs-service',
  'reports-service', 'ads-service', 'merchant-dashboard-bff'
];

let dockerCompose = `version: '3.8'

services:
  traefik:
    image: traefik:2.10
    command: >
      --providers.docker=true
      --providers.docker.exposedbydefault=false
      --entrypoints.web.address=:80
      --entrypoints.websecure.address=:443
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    restart: unless-stopped
    networks:
      - backend

  zookeeper:
    image: confluentinc/cp-zookeeper:7.6.1
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
      ZOOKEEPER_TICK_TIME: 2000
    ports:
      - "2181:2181"
    restart: unless-stopped
    networks:
      - backend

  kafka:
    image: confluentinc/cp-kafka:7.6.1
    depends_on:
      - zookeeper
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_LISTENERS: PLAINTEXT://0.0.0.0:9092
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:9092
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: PLAINTEXT:PLAINTEXT
      KAFKA_INTER_BROKER_LISTENER_NAME: PLAINTEXT
      KAFKA_AUTO_CREATE_TOPICS_ENABLE: "true"
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
    ports:
      - "9092:9092"
    restart: unless-stopped
    networks:
      - backend

  redis:
    image: redis:7.4-alpine
    command: ["redis-server", "--appendonly", "yes"]
    ports:
      - "6379:6379"
    restart: unless-stopped
    networks:
      - backend

  jaeger:
    image: jaegertracing/all-in-one:latest
    environment:
      - COLLECTOR_OTLP_ENABLED=true
    ports:
      - "16686:16686"
      - "4317:4317"
      - "4318:4318"
    restart: unless-stopped
    networks:
      - backend

`;

for (const svc of services) {
  let port = 3000;
  // match ports from test-boot.js
  if (svc === 'auth-service') port = 3101;
  if (svc === 'merchant-service') port = 3102;
  if (svc === 'users-service') port = 3103;
  if (svc === 'catalog-service') port = 3104;
  if (svc === 'payments-service') port = 3105;
  if (svc === 'orders-service') port = 3106;
  if (svc === 'reviews-service') port = 3107;
  if (svc === 'promotions-service') port = 3108;
  if (svc === 'communications-service') port = 3109;
  if (svc === 'audit-logs-service') port = 3110;
  if (svc === 'reports-service') port = 3111;
  if (svc === 'ads-service') port = 3112;
  if (svc === 'merchant-dashboard-bff') port = 3113;
  if (svc === 'gateway') port = 4000;

  dockerCompose += `  ${svc}:
    build:
      context: .
      dockerfile: Dockerfile
    image: golo-${svc}:latest
    env_file: .env
    depends_on:
      - kafka
      - redis
      - jaeger
    environment:
      - PORT=${port}
      - KAFKA_BROKERS=kafka:9092
      - REDIS_HOST=redis
      - MONGODB_URI=mongodb://localhost:27017/golo_backend
      - SERVICE_NAME=${svc}
      - OTEL_EXPORTER_OTLP_ENDPOINT=http://jaeger:4318/v1/traces
    command: ["npm", "run", "${svc.replace('-service', '')}:start"]
    ports:
      - "${port}:${port}"
    restart: unless-stopped
    networks:
      - backend
`;
}

dockerCompose += `
networks:
  backend:
    driver: bridge
`;

fs.writeFileSync(path.join(__dirname, 'docker-compose.yml'), dockerCompose);
console.log('docker-compose.yml updated successfully.');
