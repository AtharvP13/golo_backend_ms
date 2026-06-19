const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const services = [
  { name: 'auth-service', port: 3101 },
  { name: 'merchant-service', port: 3102 },
  { name: 'users-service', port: 3103 },
  { name: 'catalog-service', port: 3104 },
  { name: 'payments-service', port: 3105 },
  { name: 'orders-service', port: 3106 },
  { name: 'reviews-service', port: 3107 },
  { name: 'promotions-service', port: 3108 },
  { name: 'communications-service', port: 3109 },
  { name: 'audit-logs-service', port: 3110 },
  { name: 'reports-service', port: 3111 },
  { name: 'ads-service', port: 3112 },
  { name: 'merchant-dashboard-bff', port: 3113 }
];

const fetchJson = (url) => {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
};

const delay = ms => new Promise(r => setTimeout(r, ms));

async function extract() {
  const combined = {};
  for (const s of services) {
    console.log(`Starting ${s.name}...`);
    const proc = spawn('node', [`dist/services/${s.name}/src/main.js`], {
      env: { ...process.env, PORT: s.port, ENABLE_KAFKA: 'false' }
    });
    
    await delay(6000); // Wait for it to boot
    
    try {
      console.log(`Fetching swagger for ${s.name}...`);
      const data = await fetchJson(`http://127.0.0.1:${s.port}/api/docs-json`);
      combined[s.name] = data;
      console.log(`Success for ${s.name}`);
    } catch (e) {
      console.error(`Failed for ${s.name}`, e.message);
    }
    
    proc.kill();
    await delay(1000);
  }
  
  fs.writeFileSync('C:\\Users\\Victus\\.gemini\\antigravity-ide\\brain\\d415c571-b7c3-4244-a0ac-375061cb7b3b\\swagger-spec.json', JSON.stringify(combined, null, 2));
  console.log('Done!');
}

extract();
