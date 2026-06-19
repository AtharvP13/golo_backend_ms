const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, 'services');

function findFiles(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      if (file !== 'node_modules' && file !== 'dist') {
        findFiles(filePath, files);
      }
    } else if (filePath.endsWith('.controller.ts')) {
      files.push(filePath);
    }
  }
  return files;
}

const controllerFiles = findFiles(servicesDir);
let markdown = '# GOLO Backend API Documentation\n\nAll endpoints are prefixed with the base URL: `https://atharvp13-golo-backend.hf.space`\n\n';

for (const file of controllerFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const serviceMatch = file.match(/services[\\\/](.*?)[\\\/]/);
  const serviceName = serviceMatch ? serviceMatch[1] : 'Unknown';
  
  const controllerMatch = content.match(/@Controller\(['"]([^'"]+)['"]\)/);
  if (!controllerMatch) continue;
  
  let prefix = controllerMatch[1];
  if (!prefix.startsWith('/')) prefix = '/' + prefix;
  
  const routes = [];
  
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let methodMatch = line.match(/@(Get|Post|Put|Delete|Patch)\(['"]([^'"]*)['"]\)/);
    if (!methodMatch) {
       methodMatch = line.match(/@(Get|Post|Put|Delete|Patch)\(\)/);
    }
    
    if (methodMatch) {
      const httpMethod = methodMatch[1].toUpperCase();
      let routePath = methodMatch[2] || '';
      
      let fullPath = prefix;
      if (routePath && routePath !== '/') {
        if (fullPath.endsWith('/')) {
            fullPath += routePath.startsWith('/') ? routePath.substring(1) : routePath;
        } else {
            fullPath += routePath.startsWith('/') ? routePath : '/' + routePath;
        }
      }
      
      // Try to find the method name to give some context
      let methodName = 'Unknown method';
      for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
         const funcMatch = lines[j].match(/async ([a-zA-Z0-9_]+)\s*\(/);
         if (funcMatch) {
            methodName = funcMatch[1];
            break;
         }
      }
      
      routes.push(`- **${httpMethod}** \`${fullPath}\` *(Method: ${methodName})*`);
    }
  }
  
  if (routes.length > 0) {
    markdown += `## ${serviceName} (${prefix})\n`;
    routes.forEach(r => markdown += r + '\n');
    markdown += '\n';
  }
}

fs.writeFileSync(path.join('C:', 'Users', 'Victus', '.gemini', 'antigravity-ide', 'brain', 'd415c571-b7c3-4244-a0ac-375061cb7b3b', 'api_documentation.md'), markdown);
console.log('API documentation generated at artifacts/api_documentation.md');
