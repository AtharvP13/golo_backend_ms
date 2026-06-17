import { randomUUID } from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const requestId = (req.headers['x-request-id'] as string) || randomUUID();
    const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4();

    req.headers['x-request-id'] = requestId;
    req.headers['x-correlation-id'] = correlationId;
    req.headers['x-service-origin'] = 'gateway';

    res.setHeader('x-request-id', requestId);
    res.setHeader('x-correlation-id', correlationId);
    res.setHeader('x-service-origin', 'gateway');

    next();
  }
}
