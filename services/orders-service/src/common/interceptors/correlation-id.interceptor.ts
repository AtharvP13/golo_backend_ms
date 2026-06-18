import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { randomUUID } from 'crypto';

@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() === 'http') {
      const request = context.switchToHttp().getRequest();
      const response = context.switchToHttp().getResponse();

      let correlationId = request.headers['x-correlation-id'];
      if (!correlationId) {
        correlationId = randomUUID();
        request.headers['x-correlation-id'] = correlationId;
      }
      
      // Attach to the request object directly for easy access
      request.correlationId = correlationId;
      
      // Set response header
      if (response && typeof response.setHeader === 'function') {
        response.setHeader('x-correlation-id', correlationId);
      }
    }

    return next.handle();
  }
}
