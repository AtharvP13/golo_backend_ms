import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { Logger as PinoLogger } from 'nestjs-pino';
import { NestFactory } from '@nestjs/core';
import { MerchantModule } from './merchant.module';

async function bootstrap() {
  const app = await NestFactory.create(MerchantModule);
  const port = Number(process.env.PORT || 3000);

  app.setGlobalPrefix('api/merchant');
  await app.listen(port);

  console.log(`Merchant service pilot listening on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Merchant service failed to start', error);
  process.exit(1);
});
