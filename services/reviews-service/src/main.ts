import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { Logger as PinoLogger } from 'nestjs-pino';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ReviewsModule } from './reviews.module';

async function bootstrap() {
  const app = await NestFactory.create(ReviewsModule);
  app.useLogger(app.get(PinoLogger));
  const port = Number(process.env.PORT || 3000);

  app.setGlobalPrefix('api');
  await app.listen(port);
  console.log(`Reviews service listening on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Reviews service failed to start', error);
  process.exit(1);
});
