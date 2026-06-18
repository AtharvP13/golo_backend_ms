import { Controller, Logger, Optional } from '@nestjs/common';
import { Ctx, KafkaContext, MessagePattern, EventPattern, Payload } from '@nestjs/microservices';
import { AuditLogsService } from './audit-logs.service';
import { KAFKA_TOPICS } from '../common/constants/kafka-topics';

@Controller()
export class AuditLogsKafkaController {
  private readonly logger = new Logger(AuditLogsKafkaController.name);

  constructor(private readonly auditLogsService: AuditLogsService) {}

  private async processGenericEvent(eventType: string, event: any) {
    if (!event?.metadata) {
      this.logger.warn(`Received event ${eventType} without standard envelope`);
      return;
    }
    await this.auditLogsService.logEvent(eventType, event);
  }

  @EventPattern(KAFKA_TOPICS.USER_REGISTERED)
  async handleUserRegistered(@Payload() event: any) {
    await this.processGenericEvent(KAFKA_TOPICS.USER_REGISTERED, event);
  }

  @EventPattern(KAFKA_TOPICS.ORDER_CREATED)
  async handleOrderCreated(@Payload() event: any) {
    await this.processGenericEvent(KAFKA_TOPICS.ORDER_CREATED, event);
  }

  @EventPattern(KAFKA_TOPICS.PAYMENT_INITIATED)
  async handlePaymentInitiated(@Payload() event: any) {
    await this.processGenericEvent(KAFKA_TOPICS.PAYMENT_INITIATED, event);
  }

  @EventPattern(KAFKA_TOPICS.PAYMENT_SUCCESS)
  async handlePaymentSuccess(@Payload() event: any) {
    await this.processGenericEvent(KAFKA_TOPICS.PAYMENT_SUCCESS, event);
  }

  @EventPattern(KAFKA_TOPICS.PAYMENT_FAILED)
  async handlePaymentFailed(@Payload() event: any) {
    await this.processGenericEvent(KAFKA_TOPICS.PAYMENT_FAILED, event);
  }

  @EventPattern(KAFKA_TOPICS.ORDER_CONFIRMED)
  async handleOrderConfirmed(@Payload() event: any) {
    await this.processGenericEvent(KAFKA_TOPICS.ORDER_CONFIRMED, event);
  }

  @EventPattern(KAFKA_TOPICS.NOTIFICATION_SENT)
  async handleNotificationSent(@Payload() event: any) {
    await this.processGenericEvent(KAFKA_TOPICS.NOTIFICATION_SENT, event);
  }

  // Keep list endpoint for UI
  @MessagePattern(KAFKA_TOPICS.AUDIT_LOG_LIST)
  async handleListLogs(@Payload() message: any, @Ctx() context: KafkaContext) {
    const page = Number(message?.payload?.page || message?.page) || 1;
    const limit = Number(message?.payload?.limit || message?.limit) || 50;
    const correlationId = message?.metadata?.correlationId || message?.headers?.['x-correlation-id'] || 'unknown';
    
    try {
      const result = await this.auditLogsService.getAllLogs(page, limit);
      return {
        success: true,
        data: result,
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(`Failed AUDIT_LOG_LIST: ${error.message}`);
      return {
        success: false,
        error: { message: error.message },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
