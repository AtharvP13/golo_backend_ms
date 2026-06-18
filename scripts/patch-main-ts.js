const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, '..', 'services');

const importStatement = `import { MicroserviceOptions, Transport } from '@nestjs/microservices';\n`;

const microserviceInitCode = `
  const kafkaEnabled = process.env.ENABLE_KAFKA === 'true';
  if (kafkaEnabled) {
    const groupId = process.env.KAFKA_GROUP_ID || (process.env.SERVICE_NAME || 'default') + '-consumer-group';
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.KAFKA,
      options: {
        client: {
          brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
        },
        consumer: {
          groupId: groupId,
        },
      },
    });
    await app.startAllMicroservices();
    console.log(\`Kafka microservice connected with groupId: \${groupId}\`);
  }
`;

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
      
      if (!content.includes('connectMicroservice')) {
        // Add import if not present
        if (!content.includes('@nestjs/microservices')) {
          content = importStatement + content;
        }

        // Insert microserviceInitCode before app.listen(...)
        // Need to find await app.listen
        const listenIndex = content.indexOf('await app.listen');
        if (listenIndex !== -1) {
          content = content.substring(0, listenIndex) + microserviceInitCode + '\n  ' + content.substring(listenIndex);
          fs.writeFileSync(fullPath, content);
          console.log(`Patched ${fullPath}`);
        } else {
           console.log(`Could not find 'await app.listen' in ${fullPath}`);
        }
      } else {
          console.log(`Already patched: ${fullPath}`);
      }
    }
  }
}

findAndPatch(servicesDir);
