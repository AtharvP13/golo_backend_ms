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

# Start all 14 microservices and the gateway using PM2
echo "Starting PM2 ecosystem..."
export PM2_HOME=/app/.pm2
pm2-runtime start ecosystem.config.js
