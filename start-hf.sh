#!/bin/sh

echo "Starting all microservices for Hugging Face Spaces..."

export ENABLE_KAFKA=false

# Point gateway to localhost where the services are running inside this container
export AUTH_SERVICE_URL=http://localhost:3101
export USER_SERVICE_URL=http://localhost:3103
export ORDERS_SERVICE_URL=http://localhost:3104
export PAYMENTS_SERVICE_URL=http://localhost:3105
export COMMUNICATIONS_SERVICE_URL=http://localhost:3106
export AUDIT_SERVICE_URL=http://localhost:3108

# Start services in the background
SERVICE_NAME=auth-service PORT=3101 node dist/services/auth-service/src/main.js &
SERVICE_NAME=users-service PORT=3103 node dist/services/users-service/src/main.js &
SERVICE_NAME=orders-service PORT=3104 node dist/services/orders-service/src/main.js &
SERVICE_NAME=payments-service PORT=3105 node dist/services/payments-service/src/main.js &
SERVICE_NAME=communications-service PORT=3106 node dist/services/communications-service/src/main.js &
SERVICE_NAME=audit-logs-service PORT=3108 node dist/services/audit-logs-service/src/main.js &

# Give them a few seconds to start up
sleep 3

# Start the gateway in the foreground so the container stays alive
export PORT=7860
echo "Starting gateway on port 7860..."
SERVICE_NAME=gateway node dist/services/gateway/src/main.js
