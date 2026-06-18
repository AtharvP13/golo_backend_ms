const { spawn } = require('child_process');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const services = [
  { name: 'AUTH', path: 'services/auth-service', color: '\x1b[36m', port: 3101 }, // cyan
  { name: 'USERS', path: 'services/users-service', color: '\x1b[32m', port: 3103 }, // green
  { name: 'ORDERS', path: 'services/orders-service', color: '\x1b[33m', port: 3104 }, // yellow
  { name: 'PAYMENTS', path: 'services/payments-service', color: '\x1b[35m', port: 3105 }, // magenta
  { name: 'COMMS', path: 'services/communications-service', color: '\x1b[34m', port: 3106 }, // blue
  { name: 'AUDIT', path: 'services/audit-logs-service', color: '\x1b[31m', port: 3108 }, // red
];

const processes = [];

console.log('Starting all microservices...');

services.forEach((service) => {
  const mainPath = path.join(__dirname, '..', 'dist', service.path, 'src', 'main.js');
  
  const child = spawn('node', [mainPath], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, SERVICE_NAME: service.name.toLowerCase() + '-service', PORT: service.port },
    stdio: 'pipe'
  });

  child.stdout.on('data', (data) => {
    process.stdout.write(`${service.color}[${service.name}]\x1b[0m ${data}`);
  });

  child.stderr.on('data', (data) => {
    process.stderr.write(`${service.color}[${service.name} ERR]\x1b[0m ${data}`);
  });

  child.on('close', (code) => {
    console.log(`${service.color}[${service.name}]\x1b[0m exited with code ${code}`);
  });

  processes.push(child);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nReceived SIGINT. Shutting down all services gracefully...');
  processes.forEach(p => p.kill('SIGTERM'));
  setTimeout(() => {
    processes.forEach(p => p.kill('SIGKILL'));
    process.exit(0);
  }, 5000);
});
