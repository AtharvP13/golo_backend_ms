import { HealthController } from './health.controller';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { MerchantDashboardModule } from './dashboard/merchant-dashboard.module';

@Module({
  controllers: [HealthController],
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        genReqId: (req: any) => req.headers['x-correlation-id'],
      },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MerchantDashboardModule,
  ],
})
export class AppModule {}
