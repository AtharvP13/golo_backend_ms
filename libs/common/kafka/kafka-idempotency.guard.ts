import { CanActivate, ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../../services/merchant-dashboard-bff/src/common/services/redis.service';

@Injectable()
export class KafkaIdempotencyGuard implements CanActivate {
  private readonly logger = new Logger(KafkaIdempotencyGuard.name);

  constructor(private readonly redisService: RedisService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const rpcCtx = context.switchToRpc();
    const data = rpcCtx.getData();
    
    // Kafka envelope structure: { value: { metadata: { correlationId: '...' }, payload: { ... } } }
    const message = data.value;
    if (!message || !message.metadata || !message.metadata.correlationId) {
      // If no correlation ID, we can't ensure idempotency. Let it pass.
      return true;
    }

    const correlationId = message.metadata.correlationId;
    const topic = context.getHandler().name; // or context.getClass().name depending on how it's wired
    
    const idempotencyKey = `idempotency:${topic}:${correlationId}`;

    try {
      if (this.redisService.isEnabled()) {
        const client = this.redisService.getClient();
        if (client) {
          // setnx returns 1 if key was set, 0 if it already existed
          const result = await client.setNX(idempotencyKey, 'processing');
          
          if (result === 0) {
            this.logger.warn(`Idempotency hit! Skipping duplicate message for correlationId: ${correlationId}`);
            return false;
          }

          // Expire the key after 24 hours to prevent Redis bloat
          await client.expire(idempotencyKey, 86400);
        }
      }
      return true;
    } catch (err) {
      this.logger.error(`Error checking idempotency for ${correlationId}: ${err.message}`);
      // Fail open: let it process if Redis fails rather than dropping messages
      return true;
    }
  }
}
