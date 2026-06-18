import { HealthController } from './health.controller';
import { JwtStrategy } from './common/strategies/jwt.strategy';
import { LoggerModule } from 'nestjs-pino';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { MongooseModule } from '@nestjs/mongoose';
import { OrdersModule } from './orders/orders.module';
import { InternalHttpModule } from './common/services/internal-http.module';
import { OutboxModule } from './outbox/outbox.module';
import { ScheduleModule } from '@nestjs/schedule';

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
            envFilePath: ['.env'],
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const uri =
          configService.get<string>('config.mongodb.uri') ||
          process.env.MONGODB_URI ||
          'mongodb://mongo:nexaprime123@62.72.23.96:27017/?authSource=admin&directConnection=true';

        return {
          uri,
          serverSelectionTimeoutMS: 10000,
          connectTimeoutMS: 10000,
          retryWrites: true,
          retryReads: true,
        };
      },
      inject: [ConfigService],
    }),
    
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        const expiresIn = configService.get<string>('JWT_EXPIRATION') || '15m';

        if (!secret) {
          throw new Error('JWT_SECRET is not defined in environment variables');
        }

        return {
          secret,
          signOptions: { expiresIn: expiresIn as any },
        };
      },
      inject: [ConfigService],
    }),
    InternalHttpModule,
    OrdersModule,
    OutboxModule,
    ScheduleModule.forRoot(),
  ],
  providers: [JwtStrategy],
})
export class AppModule {}
