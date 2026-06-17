import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { Logger as PinoLogger } from 'nestjs-pino';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useLogger(app.get(PinoLogger));
  const port = Number(process.env.PORT || 3000);

  app.setGlobalPrefix('api');
  await app.listen(port);
  console.log(`Catalog service listening on port ${port}`);
}
bootstrap();
