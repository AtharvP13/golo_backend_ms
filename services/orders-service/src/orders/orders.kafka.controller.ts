import { Controller, Logger, Optional } from '@nestjs/common';
import { Ctx, KafkaContext, MessagePattern, EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../common/constants/kafka-topics';
import { KafkaService } from '../kafka/kafka.service';
import { OrderStatus } from './schemas/order.schema';
import { OrdersService } from './orders.service';

@Controller()
export class OrdersKafkaController {
  private readonly logger = new Logger(OrdersKafkaController.name);

  constructor(
    private readonly ordersService: OrdersService,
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

  @MessagePattern(KAFKA_TOPICS.ORDER_GET_MERCHANT)
  async handleGetMerchantOrders(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const correlationId = this.getCorrelationId(message);

    try {
      const result = await this.ordersService.getMerchantOrders(
        value.merchantId,
        Number(value.page || 1),
        Number(value.limit || 20),
        value.status,
      );
      return this.success(result, correlationId);
    } catch (error) {
      this.logger.error(`Failed ORDER_GET_MERCHANT: ${error.message}`);
      return this.failure(error, correlationId);
    }
  }

  @MessagePattern(KAFKA_TOPICS.ORDER_GET_STATS)
  async handleGetMerchantStats(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const correlationId = this.getCorrelationId(message);

    try {
      const result = await this.ordersService.getMerchantOrderStats(value.merchantId);
      return this.success(result, correlationId);
    } catch (error) {
      this.logger.error(`Failed ORDER_GET_STATS: ${error.message}`);
      return this.failure(error, correlationId);
    }
  }

  @MessagePattern(KAFKA_TOPICS.ORDER_UPDATE_STATUS)
  async handleUpdateOrderStatus(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const correlationId = this.getCorrelationId(message);

    try {
      const result = await this.ordersService.updateOrderStatus(
        value.merchantId,
        value.orderId,
        value.status as OrderStatus,
      );

      if (this.kafkaService && result?.success) {
        await this.kafkaService.emit(
          KAFKA_TOPICS.ORDER_STATUS_UPDATED,
          {
            orderId: result?.data?._id,
            status: result?.data?.status,
            merchantId: value.merchantId,
          },
          correlationId,
        );
      }

      return this.success(result, correlationId);
    } catch (error) {
      this.logger.error(`Failed ORDER_UPDATE_STATUS: ${error.message}`);
      return this.failure(error, correlationId);
    }
  }

  @MessagePattern('voucher.claimed.v1')
  async handleVoucherClaimed(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const correlationId = this.getCorrelationId(message);

    try {
      this.logger.log(`Received voucher.claimed.v1 for voucherId: ${value.voucherId}`);
      const result = await this.ordersService.createOrder(
        value.userId,
        value.merchantId,
        value.amount,
        value.itemsCount || 1,
        value.voucherId,
      );
      return this.success(result, correlationId);
    } catch (error) {
      this.logger.error(`Failed handling voucher.claimed.v1: ${error.message}`);
      return this.failure(error, correlationId);
    }
  }

  @EventPattern(KAFKA_TOPICS.PAYMENT_SUCCESS)
  async handlePaymentSuccess(@Payload() event: any) {
    const { metadata, payload } = event;
    const corrId = metadata?.correlationId || 'unknown-corr-id';
    
    try {
      this.logger.log(`[${corrId}] Consumed payment.success for order ${payload.orderId}`);
      await this.ordersService.processPaymentSuccess(payload.orderId, corrId);
    } catch (err) {
      this.logger.error(`[${corrId}] Failed to process payment.success for order ${payload.orderId}: ${err.message}`);
    }
  }

  @EventPattern(KAFKA_TOPICS.PAYMENT_FAILED)
  async handlePaymentFailed(@Payload() event: any) {
    const { metadata, payload } = event;
    const corrId = metadata?.correlationId || 'unknown-corr-id';
    
    try {
      this.logger.log(`[${corrId}] Consumed payment.failed for order ${payload.orderId}`);
      await this.ordersService.processPaymentFailed(payload.orderId, corrId);
    } catch (err) {
      this.logger.error(`[${corrId}] Failed to process payment.failed for order ${payload.orderId}: ${err.message}`);
    }
  }
}
