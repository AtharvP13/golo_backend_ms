const fs = require('fs');
const path = require('path');

const servicesDir = path.join(__dirname, 'services');

if (fs.existsSync(servicesDir)) {
  const services = fs.readdirSync(servicesDir);

  for (const service of services) {
    const mainPath = path.join(servicesDir, service, 'src', 'main.ts');
    if (!fs.existsSync(mainPath)) continue;

    let content = fs.readFileSync(mainPath, 'utf8');

    if (!content.includes('SwaggerModule')) {
      // Add import
      content = `import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';\n` + content;

      // Find app initialization
      const appCreateRegex = /(const app = await NestFactory\.create\(.*?\);)/;
      
      const swaggerSetup = `
  const config = new DocumentBuilder()
    .setTitle('${service.replace('-service', '').toUpperCase()} API')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
`;

      content = content.replace(appCreateRegex, `$1\n${swaggerSetup}`);
      fs.writeFileSync(mainPath, content);
      console.log(`Added Swagger to ${service}`);
    }
  }
}
