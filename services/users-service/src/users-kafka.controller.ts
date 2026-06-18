import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { UsersService } from './users.service';
import { KafkaService } from './kafka/kafka.service';
import { KAFKA_TOPICS } from './common/constants/kafka-topics';

@Controller()
export class UsersKafkaController {
  private readonly logger = new Logger(UsersKafkaController.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly kafkaService: KafkaService,
  ) {}

  @EventPattern(KAFKA_TOPICS.USER_REGISTERED)
  async handleUserRegistered(
    @Payload() event: {
      metadata: { correlationId: string; eventId: string; version: number; emittedAt: string; retries?: number };
      payload: { userId: string; email: string; role: string; accountType?: string; timestamp?: string };
    }
  ) {
    const { metadata, payload } = event;
    const corrId = metadata?.correlationId || 'unknown-corr-id';
    
    try {
      this.logger.log(`[${corrId}] Consumed ${KAFKA_TOPICS.USER_REGISTERED} event for user ${payload.userId}`);
      await this.usersService.createUserProfile(payload, corrId);
    } catch (err) {
      this.logger.error(`[${corrId}] Error processing ${KAFKA_TOPICS.USER_REGISTERED} for ${payload.userId}: ${err.message}`);
      const retries = metadata.retries || 0;

      if (retries < 3) {
        this.logger.warn(`[${corrId}] Retrying event for user ${payload.userId} (attempt ${retries + 1}/3)`);
        await this.kafkaService.emit(KAFKA_TOPICS.USER_REGISTERED, {
          metadata: { ...metadata, retries: retries + 1 },
          payload,
        });
      } else {
        this.logger.error(`[${corrId}] Event failed after 3 retries, sending to DLQ: ${payload.userId}`);
        await this.kafkaService.emit(KAFKA_TOPICS.USER_REGISTERED_DLQ, event);
      }
    }
  }

  @EventPattern(KAFKA_TOPICS.USER_REGISTERED_DLQ)
  async handleDLQ(
    @Payload() event: any
  ) {
    const corrId = event?.metadata?.correlationId || 'unknown-corr-id';
    const userId = event?.payload?.userId || 'unknown-user';
    this.logger.error(`[${corrId}] DLQ event for ${userId} - Manual intervention required`);
    // Optionally: store DLQ events in Mongo, expose via /admin/dlq, etc.
  }
}
