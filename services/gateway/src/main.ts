import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { otelSDK } from '@libs/common/tracing/tracing';
otelSDK.start();

import { Logger } from '@nestjs/common';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as http from 'node:http';
import * as https from 'node:https';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  const config = new DocumentBuilder()
    .setTitle('GATEWAY API')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  app.useLogger(new Logger());
  const port = Number(process.env.PORT || 3000);

  const server = app.getHttpServer();
  
  server.on('upgrade', (req, socket, head) => {
    if (!req.url?.startsWith('/socket.io/')) {
      socket.destroy();
      return;
    }

    // socket.io v4 encodes the namespace in the `p` query parameter
    // e.g. /socket.io/?EIO=4&transport=websocket&p=%2Freports
    let namespace = '/';
    try {
      const url = new URL(req.url, 'http://localhost');
      namespace = url.searchParams.get('p') || '/';
    } catch {
      namespace = '/';
    }

    // Route WebSocket upgrades by namespace
    let targetUrl: string;
    if (namespace === '/reports') {
      targetUrl = process.env.REPORTS_SERVICE_URL || 'http://127.0.0.1:3111';
      console.log(`WS upgrade: namespace=/reports → Reports Service (${targetUrl})`);
    } else {
      // /chat, /calls, default → Communications Service
      targetUrl = process.env.COMMUNICATIONS_SERVICE_URL || 'http://127.0.0.1:3109';
      console.log(`WS upgrade: namespace=${namespace} → Communications Service (${targetUrl})`);
    }

    const target = new URL(targetUrl);

    const options = {
      hostname: target.hostname,
      port: target.port,
      path: req.url,
      method: req.method,
      headers: req.headers,
    };

    const transport = target.protocol === 'https:' ? https : http;
    const proxyReq = transport.request(options);

    proxyReq.on('upgrade', (proxyRes, proxySocket, proxyHead) => {
      let responseHeaders = `HTTP/${req.httpVersion} ${proxyRes.statusCode} ${proxyRes.statusMessage}\r\n`;
      for (const [key, value] of Object.entries(proxyRes.headers)) {
        if (Array.isArray(value)) {
          value.forEach((v) => (responseHeaders += `${key}: ${v}\r\n`));
        } else {
          responseHeaders += `${key}: ${value}\r\n`;
        }
      }
      responseHeaders += '\r\n';
      socket.write(responseHeaders);

      if (proxyHead && proxyHead.length) socket.write(proxyHead);

      socket.pipe(proxySocket);
      proxySocket.pipe(socket);
    });

    proxyReq.on('error', (err) => {
      console.error(`WebSocket proxy error (namespace=${namespace}):`, err);
      socket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n');
    });

    req.pipe(proxyReq);
  });

  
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
  console.log(`Gateway service is running on port ${port}`);
}

bootstrap();
