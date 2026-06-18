import { Injectable, Logger, Optional } from '@nestjs/common';
import { KafkaService } from '../kafka/kafka.service';
import { KAFKA_TOPICS } from '../common/constants/kafka-topics';
import { randomUUID } from 'crypto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(@Optional() private readonly kafkaService?: KafkaService) {}

  async handleUserRegistered(payload: any, correlationId: string) {
    const logPrefix = correlationId ? `[${correlationId}] ` : '';
    this.logger.log(`${logPrefix}Sending Welcome Email to user ${payload.userId}`);
    
    // Mock sending email
    await this.emitNotificationSent(
      'email',
      payload.userId,
      payload.email || 'unknown@example.com',
      correlationId
    );
  }

  async handleOrderConfirmed(payload: any, correlationId: string) {
    const logPrefix = correlationId ? `[${correlationId}] ` : '';
    this.logger.log(`${logPrefix}Sending Order Confirmation Email & SMS for order ${payload.orderId}`);
    
    // Mock sending email
    await this.emitNotificationSent(
      'email',
      payload.userId,
      `Order ${payload.orderId} Confirmed`,
      correlationId
    );

    // Mock sending SMS
    await this.emitNotificationSent(
      'sms',
      payload.userId,
      `Your order ${payload.orderId} is confirmed!`,
      correlationId
    );
  }

  private async emitNotificationSent(type: string, userId: string, recipient: string, correlationId: string) {
    if (!this.kafkaService) return;

    const notificationId = randomUUID();
    
    await this.kafkaService.emit(KAFKA_TOPICS.NOTIFICATION_SENT, {
      metadata: {
        correlationId,
        eventId: randomUUID(),
        source: 'communications-service',
        version: 1,
        emittedAt: new Date().toISOString(),
        traceParent: '',
      },
      payload: {
        notificationId,
        recipient,
        type,
        userId,
      }
    });
    
    this.logger.log(`[${correlationId}] Emitted notification.sent for notification ${notificationId}`);
  }
}
