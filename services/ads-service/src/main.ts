import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { Logger as PinoLogger } from 'nestjs-pino';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle('ADS API')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  app.useLogger(app.get(PinoLogger));

  // Configure Kafka Microservice
  const kafkaEnabled = process.env.ENABLE_KAFKA === 'true';
  if (kafkaEnabled) {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.KAFKA,
      options: {
        client: {
          brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
        },
        consumer: {
          groupId: 'ads-consumer',
        },
      },
    });
  }

  app.enableCors({
    origin: true,
    credentials: true,
  });

  if (kafkaEnabled) {
    await app.startAllMicroservices();
    console.log('Kafka microservice connected with groupId: ads-consumer');
  }
  
  const port = Number(process.env.PORT || 3000);
  await app.listen(port);
  console.log(`Ads Service is running on port ${port}`);
}
bootstrap();
