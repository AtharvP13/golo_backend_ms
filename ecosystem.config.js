module.exports = {
  apps: [
    {
      name: 'auth-service',
      script: 'dist/services/auth-service/src/main.js',
      env: { SERVICE_NAME: 'auth-service', PORT: 3101 }
    },
    {
      name: 'merchant-service',
      script: 'dist/services/merchant-service/src/main.js',
      env: { SERVICE_NAME: 'merchant-service', PORT: 3102 }
    },
    {
      name: 'users-service',
      script: 'dist/services/users-service/src/main.js',
      env: { SERVICE_NAME: 'users-service', PORT: 3103 }
    },
    {
      name: 'catalog-service',
      script: 'dist/services/catalog-service/src/main.js',
      env: { SERVICE_NAME: 'catalog-service', PORT: 3104 }
    },
    {
      name: 'payments-service',
      script: 'dist/services/payments-service/src/main.js',
      env: { SERVICE_NAME: 'payments-service', PORT: 3105 }
    },
    {
      name: 'orders-service',
      script: 'dist/services/orders-service/src/main.js',
      env: { SERVICE_NAME: 'orders-service', PORT: 3106 }
    },
    {
      name: 'reviews-service',
      script: 'dist/services/reviews-service/src/main.js',
      env: { SERVICE_NAME: 'reviews-service', PORT: 3107 }
    },
    {
      name: 'promotions-service',
      script: 'dist/services/promotions-service/src/main.js',
      env: { SERVICE_NAME: 'promotions-service', PORT: 3108 }
    },
    {
      name: 'communications-service',
      script: 'dist/services/communications-service/src/main.js',
      env: { SERVICE_NAME: 'communications-service', PORT: 3109 }
    },
    {
      name: 'audit-logs-service',
      script: 'dist/services/audit-logs-service/src/main.js',
      env: { SERVICE_NAME: 'audit-logs-service', PORT: 3110 }
    },
    {
      name: 'reports-service',
      script: 'dist/services/reports-service/src/main.js',
      env: { SERVICE_NAME: 'reports-service', PORT: 3111 }
    },
    {
      name: 'ads-service',
      script: 'dist/services/ads-service/src/main.js',
      env: { SERVICE_NAME: 'ads-service', PORT: 3112 }
    },
    {
      name: 'merchant-dashboard-bff',
      script: 'dist/services/merchant-dashboard-bff/src/main.js',
      env: { SERVICE_NAME: 'merchant-dashboard-bff', PORT: 3113 }
    },
    {
      name: 'gateway',
      script: 'dist/services/gateway/src/main.js',
      env: { SERVICE_NAME: 'gateway', PORT: 7860 }
    }
  ]
};
