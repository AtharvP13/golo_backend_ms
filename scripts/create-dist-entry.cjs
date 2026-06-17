const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const mainJs = path.join(distDir, 'main.js');

if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

const code = `#!/usr/bin/env node

const serviceName = process.env.SERVICE_NAME;

if (!serviceName) {
  console.error("SERVICE_NAME environment variable is required to start a service via npm run start:prod.");
  console.error("Please set it, e.g., SERVICE_NAME=gateway npm run start:prod");
  process.exit(1);
}

const servicePath = require('path').join(__dirname, 'services', serviceName, 'src', 'main.js');

if (!require('fs').existsSync(servicePath)) {
  console.error(\`Service main file not found at \${servicePath}\`);
  console.error(\`Did you build the project or spell the SERVICE_NAME correctly?\`);
  process.exit(1);
}

require(servicePath);
`;

try {
  fs.writeFileSync(mainJs, code, { encoding: 'utf8' });
  // Add execute permissions
  try {
    fs.chmodSync(mainJs, 0o755);
  } catch (e) {
    // ignore
  }
} catch (error) {
  process.stderr.write(`Failed to create dist/main entry: ${error?.message || error}\n`);
  process.exit(1);
}
