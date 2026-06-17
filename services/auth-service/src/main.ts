import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { NestFactory } from '@nestjs/core';
import { AuthModule } from './auth.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AuthModule);
  app.useLogger(new Logger());
  const port = Number(process.env.PORT || 3000);

  app.setGlobalPrefix('api/auth');
  await app.listen(port);

  console.log(`Auth service pilot listening on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Auth service failed to start', error);
  process.exit(1);
});
