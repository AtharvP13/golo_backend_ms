import { HealthController } from './health.controller';
import { LoggerModule } from 'nestjs-pino';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { KafkaModule } from './kafka/kafka.module';
import { RedisModule } from './common/services/redis.module';
import { OffersModule } from './offers/offers.module';
import { VouchersModule } from './vouchers/vouchers.module';
import { BannersModule } from './banners/banners.module';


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
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        let uri = configService.get<string>('MONGODB_URI');
        if (!uri) {
           uri = process.env.MONGODB_URI;
        }
        if (!uri) {
           uri = 'mongodb://mongo:nexaprime123@62.72.23.96:27017/?authSource=admin&directConnection=true';
        }
        return {
          uri,
        };
      },
      inject: [ConfigService],
    }),
    KafkaModule,
    RedisModule,
    OffersModule,
    VouchersModule,
    BannersModule,
  ],
})
export class AppModule {}
