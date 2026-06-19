#!/bin/sh

echo "Starting all 14 microservices for Hugging Face Spaces..."

export ENABLE_KAFKA=false

# Point gateway to localhost where all services are running
export AUTH_SERVICE_URL=http://localhost:3101
export MERCHANT_SERVICE_URL=http://localhost:3102
export USER_SERVICE_URL=http://localhost:3103
export CATALOG_SERVICE_URL=http://localhost:3104
export PAYMENTS_SERVICE_URL=http://localhost:3105
export ORDERS_SERVICE_URL=http://localhost:3106
export REVIEWS_SERVICE_URL=http://localhost:3107
export PROMOTIONS_SERVICE_URL=http://localhost:3108
export COMMUNICATIONS_SERVICE_URL=http://localhost:3109
export AUDIT_LOGS_SERVICE_URL=http://localhost:3110
export REPORTS_SERVICE_URL=http://localhost:3111
export ADS_SERVICE_URL=http://localhost:3112
export MERCHANT_BFF_URL=http://localhost:3113

# Start services in the background
SERVICE_NAME=auth-service PORT=3101 node dist/services/auth-service/src/main.js &
SERVICE_NAME=merchant-service PORT=3102 node dist/services/merchant-service/src/main.js &
SERVICE_NAME=users-service PORT=3103 node dist/services/users-service/src/main.js &
SERVICE_NAME=catalog-service PORT=3104 node dist/services/catalog-service/src/main.js &
SERVICE_NAME=payments-service PORT=3105 node dist/services/payments-service/src/main.js &
SERVICE_NAME=orders-service PORT=3106 node dist/services/orders-service/src/main.js &
SERVICE_NAME=reviews-service PORT=3107 node dist/services/reviews-service/src/main.js &
SERVICE_NAME=promotions-service PORT=3108 node dist/services/promotions-service/src/main.js &
SERVICE_NAME=communications-service PORT=3109 node dist/services/communications-service/src/main.js &
SERVICE_NAME=audit-logs-service PORT=3110 node dist/services/audit-logs-service/src/main.js &
SERVICE_NAME=reports-service PORT=3111 node dist/services/reports-service/src/main.js &
SERVICE_NAME=ads-service PORT=3112 node dist/services/ads-service/src/main.js &
SERVICE_NAME=merchant-dashboard-bff PORT=3113 node dist/services/merchant-dashboard-bff/src/main.js &

# Give them a few seconds to start up
sleep 3

# Start the gateway in the foreground so the container stays alive
export PORT=7860
echo "Starting gateway on port 7860..."
SERVICE_NAME=gateway node dist/services/gateway/src/main.js
