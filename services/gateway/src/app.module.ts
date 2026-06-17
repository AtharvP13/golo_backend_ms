import { HealthController } from './health.controller';
import { LoggerModule } from 'nestjs-pino';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { GatewayController } from './gateway.controller';
import { RequestLoggingInterceptor } from './interceptors/request-logging.interceptor';
import { RequestContextMiddleware } from './middleware/request-context.middleware';

@Module({
  controllers: [HealthController, GatewayController],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLoggingInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
