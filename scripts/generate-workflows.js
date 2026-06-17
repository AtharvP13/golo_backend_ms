const fs = require('fs');
const path = require('path');

const services = [
  'gateway', 'auth-service', 'users-service', 'merchant-service',
  'catalog-service', 'orders-service', 'payments-service', 'reviews-service',
  'promotions-service', 'communications-service', 'audit-logs-service',
  'reports-service', 'ads-service', 'merchant-dashboard-bff'
];

for (const svc of services) {
  const content = `name: Deploy ${svc}

on:
  push:
    branches: [ "main" ]
    paths:
      - 'services/${svc}/**'
      - 'libs/**'
      - '.github/workflows/deploy-${svc}.yml'

jobs:
  deploy:
    uses: ./.github/workflows/docker-build.yml
    with:
      service_name: golo-${svc}
    secrets:
      GHCR_TOKEN: \${{ secrets.GITHUB_TOKEN }}
`;
  
  fs.writeFileSync(path.join(__dirname, '..', '.github', 'workflows', `deploy-${svc}.yml`), content);
}
console.log('Workflows generated successfully.');
