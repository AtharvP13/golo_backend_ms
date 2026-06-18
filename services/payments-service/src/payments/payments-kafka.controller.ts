import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../../../users-service/src/common/constants/kafka-topics';
import { PaymentsService } from './payments.service';

@Controller()
export class PaymentsKafkaController {
  private readonly logger = new Logger(PaymentsKafkaController.name);

  constructor(private readonly paymentsService: PaymentsService) {}

  @EventPattern(KAFKA_TOPICS.ORDER_CREATED)
  async handleOrderCreated(
    @Payload() event: {
      metadata: { correlationId: string; eventId: string; version: number; emittedAt: string };
      payload: { orderId: string; userId: string; merchantId: string; amount: number; items: number; currency: string; createdAt: string };
    }
  ) {
    const { metadata, payload } = event;
    const corrId = metadata?.correlationId || 'unknown-corr-id';
    
    this.logger.log(`[${corrId}] Consumed order.created for order ${payload.orderId}`);
    
    await this.paymentsService.processOrderCreatedEvent(event);
  }
}
