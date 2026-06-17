import { HealthController } from './health.controller';
import { LoggerModule } from 'nestjs-pino';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { JwtModule } from '@nestjs/jwt';
import { ReportsModule } from './reports/reports.module';
import { KafkaModule } from './kafka/kafka.module';

@Module({
  controllers: [HealthController],
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        genReqId: (req) => req.headers['x-correlation-id'],
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'supersecret123',
      signOptions: { expiresIn: '24h' },
      global: true,
    }),
    EventEmitterModule.forRoot(),
    KafkaModule,
    ReportsModule,
  ],
})
export class AppModule {}
