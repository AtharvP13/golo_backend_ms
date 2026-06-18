const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, '..', 'services');

function findAndPatch(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'node_modules' && file !== 'dist') {
        findAndPatch(fullPath);
      }
    } else if (file === 'main.ts') {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      const wrongCode = "const groupId = process.env.KAFKA_GROUP_ID || (process.env.SERVICE_NAME || 'default') + '-consumer-group';";
      const rightCode = "const groupId = (process.env.SERVICE_NAME || 'default') + '-' + (process.env.KAFKA_GROUP_ID || 'consumer-group');";
      
      if (content.includes(wrongCode)) {
        content = content.replace(wrongCode, rightCode);
        fs.writeFileSync(fullPath, content);
        console.log(`Patched main.ts in ${fullPath}`);
      }
    } else if (file === 'kafka.service.ts') {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      const wrongCode = "const groupId = this.configService.get<string>('KAFKA_GROUP_ID') || 'golo-consumer-group';";
      const rightCode = "const groupId = (process.env.SERVICE_NAME || 'default') + '-' + (this.configService.get<string>('KAFKA_GROUP_ID') || 'consumer-group');";
      
      if (content.includes(wrongCode)) {
        content = content.replace(wrongCode, rightCode);
        fs.writeFileSync(fullPath, content);
        console.log(`Patched kafka.service.ts in ${fullPath}`);
      }
    }
  }
}

findAndPatch(servicesDir);

// Also patch auth-service/src/kafka.service.ts which has a different name
const authKafka = path.join(servicesDir, 'auth-service', 'src', 'kafka.service.ts');
if (fs.existsSync(authKafka)) {
  let content = fs.readFileSync(authKafka, 'utf8');
  const wrongCode = "const groupId = this.configService.get<string>('KAFKA_GROUP_ID') || 'golo-consumer-group';";
  const rightCode = "const groupId = (process.env.SERVICE_NAME || 'default') + '-' + (this.configService.get<string>('KAFKA_GROUP_ID') || 'consumer-group');";
  if (content.includes(wrongCode)) {
    content = content.replace(wrongCode, rightCode);
    fs.writeFileSync(authKafka, content);
    console.log(`Patched auth kafka.service.ts`);
  }
}
