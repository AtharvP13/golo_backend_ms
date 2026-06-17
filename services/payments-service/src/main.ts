import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { Logger as PinoLogger } from 'nestjs-pino';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('PaymentsService');
  const app = await NestFactory.create(AppModule);
  app.useLogger(app.get(PinoLogger));

  const port = Number(process.env.PORT || 3000);

  app.enableCors({
    origin: true,
    credentials: true,
  });

  await app.listen(port, '0.0.0.0');
  logger.log(`Payments service is running on port ${port}`);
}

bootstrap();
