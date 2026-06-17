import { Controller, Logger, Optional } from '@nestjs/common';
import { Ctx, KafkaContext, MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../common/constants/kafka-topics';
import { KafkaService } from '../kafka/kafka.service';
import { MerchantDashboardService } from './merchant-dashboard.service';

@Controller()
export class MerchantDashboardKafkaController {
  private readonly logger = new Logger(MerchantDashboardKafkaController.name);

  constructor(
    private readonly merchantDashboardService: MerchantDashboardService,
    @Optional() private readonly kafkaService?: KafkaService,
  ) {}

  private getEnvelope(message: any) {
    return message?.value ?? message ?? {};
  }

  private getValue(message: any) {
    const val = this.getEnvelope(message);
    if (val && typeof val === 'object' && val.metadata?.version && val.payload) {
      return val.payload;
    }
    return val;
  }

  private getCorrelationId(message: any): string {
    const val = this.getEnvelope(message);
    return val?.metadata?.correlationId ?? message?.headers?.['x-correlation-id'] ?? message?.headers?.correlationId ?? 'unknown';
  }

  private success(data: any, correlationId: string) {
    return {
      success: true,
      data,
      correlationId,
      timestamp: new Date().toISOString(),
    };
  }

  private failure(error: any, correlationId: string) {
    return {
      success: false,
      error: {
        message: error?.message || 'Internal error',
        code: error?.code || 'INTERNAL_ERROR',
      },
      correlationId,
      timestamp: new Date().toISOString(),
    };
  }

  @MessagePattern(KAFKA_TOPICS.MERCHANT_DASHBOARD_SUMMARY)
  async handleSummary(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const correlationId = this.getCorrelationId(message);

    try {
      const result = await this.merchantDashboardService.getSummary(value.merchantId);

      if (this.kafkaService && (result as any)?.success) {
        await this.kafkaService.emit("dashboard.update", result);
      }

      return this.success(result, correlationId);
    } catch (error) {
      this.logger.error(`Failed MERCHANT_DASHBOARD_SUMMARY: ${error.message}`);
      return this.failure(error, correlationId);
    }
  }
}
