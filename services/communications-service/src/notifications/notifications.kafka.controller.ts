import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../common/constants/kafka-topics';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsKafkaController {
  private readonly logger = new Logger(NotificationsKafkaController.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @EventPattern(KAFKA_TOPICS.USER_REGISTERED)
  async handleUserRegistered(@Payload() event: any) {
    const { metadata, payload } = event;
    const corrId = metadata?.correlationId || 'unknown-corr-id';
    
    try {
      this.logger.log(`[${corrId}] Consumed user.registered for user ${payload.userId}`);
      await this.notificationsService.handleUserRegistered(payload, corrId);
    } catch (err) {
      this.logger.error(`[${corrId}] Failed to process user.registered: ${err.message}`);
    }
  }

  @EventPattern(KAFKA_TOPICS.ORDER_CONFIRMED)
  async handleOrderConfirmed(@Payload() event: any) {
    const { metadata, payload } = event;
    const corrId = metadata?.correlationId || 'unknown-corr-id';
    
    try {
      this.logger.log(`[${corrId}] Consumed order.confirmed for order ${payload.orderId}`);
      await this.notificationsService.handleOrderConfirmed(payload, corrId);
    } catch (err) {
      this.logger.error(`[${corrId}] Failed to process order.confirmed: ${err.message}`);
    }
  }
}
