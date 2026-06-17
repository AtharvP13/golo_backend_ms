import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Observable } from 'rxjs';
import { Request } from 'express';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('GatewayRequest');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const requestId = String(req.headers['x-request-id'] || randomUUID());
    const correlationId = String(req.headers['x-correlation-id'] || requestId);
    const method = req.method;
    const path = req.originalUrl || req.url || '/';
    const targetService = path.startsWith('/api/auth') ? 'auth-service' : 'monolith';

    this.logger.log(
      JSON.stringify({
        requestId,
        correlationId,
        method,
        path,
        targetService,
      }),
    );

    return next.handle();
  }
}
