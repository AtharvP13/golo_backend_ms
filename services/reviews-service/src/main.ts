import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { Logger } from '@nestjs/common';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ReviewsModule } from './reviews.module';

async function bootstrap() {
  const app = await NestFactory.create(ReviewsModule);

  const config = new DocumentBuilder()
    .setTitle('REVIEWS API')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  app.useLogger(new Logger());
  const port = Number(process.env.PORT || 3000);

  app.setGlobalPrefix('api');
  
  const kafkaEnabled = process.env.ENABLE_KAFKA === 'true';
  if (kafkaEnabled) {
    const groupId = (process.env.SERVICE_NAME || 'default') + '-' + (process.env.KAFKA_GROUP_ID || 'consumer-group');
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
    console.log(`Kafka microservice connected with groupId: ${groupId}`);
  }

  await app.listen(port);
  console.log(`Reviews service listening on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Reviews service failed to start', error);
  process.exit(1);
});
