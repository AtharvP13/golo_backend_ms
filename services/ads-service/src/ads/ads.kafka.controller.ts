import { Controller, Logger } from '@nestjs/common';
import { Ctx, KafkaContext, MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../common/constants/kafka-topics';
import { AdsService } from './ads.service';

@Controller()
export class AdsKafkaController {
  private readonly logger = new Logger(AdsKafkaController.name);

  constructor(private readonly adsService: AdsService) {}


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

  @MessagePattern(KAFKA_TOPICS.AD_CREATE)
  async handleAdCreate(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const correlationId = this.getCorrelationId(message);
    const startTime = Date.now();

    this.logger.log(`Received AD_CREATE request: ${correlationId}`);

    try {
      // Validate and create ad
      const result = await this.adsService.createAd(value);

      // Emit success event
      await this.adsService.emitAdCreated(result, correlationId);

      const processingTime = Date.now() - startTime;
      this.logger.log(`AD_CREATE completed in ${processingTime}ms: ${correlationId}`);

      return {
        success: true,
        data: result,
        correlationId,
        processingTime,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const processingTime = Date.now() - startTime;
      this.logger.error(`Error processing AD_CREATE: ${error.message}`, error.stack);

      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'INTERNAL_ERROR',
        },
        correlationId,
        processingTime,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @MessagePattern(KAFKA_TOPICS.AD_GET)
  async handleAdGet(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const adId = value?.adId;
    const correlationId = this.getCorrelationId(message);

    try {
      const ad = await this.adsService.getAdById(adId);

      // Increment view count
      if (ad) {
        await this.adsService.incrementViewCount(adId);
      }

      return {
        success: true,
        data: ad,
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'NOT_FOUND',
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @MessagePattern(KAFKA_TOPICS.AD_GET_BY_CATEGORY)
  async handleAdGetByCategory(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const category = value?.category;
    const page = value?.page || 1;
    const limit = value?.limit || 10;
    const sortBy = value?.sortBy || 'createdAt';
    const sortOrder = value?.sortOrder || 'desc';
    const correlationId = this.getCorrelationId(message);

    try {
      const result = await this.adsService.getAdsByCategory(
        category,
        page,
        limit,
        sortBy,
        sortOrder,
      );

      return {
        success: true,
        data: result.ads,
        pagination: {
          total: result.total,
          page,
          limit,
          pages: Math.ceil(result.total / limit),
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'INTERNAL_ERROR',
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @MessagePattern(KAFKA_TOPICS.AD_GET_BY_USER)
  async handleAdGetByUser(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const userId = value?.userId;
    const page = value?.page || 1;
    const limit = value?.limit || 10;
    const correlationId = this.getCorrelationId(message);

    try {
      const result = await this.adsService.getAdsByUser(userId, page, limit);

      return {
        success: true,
        data: result.ads,
        pagination: {
          total: result.total,
          page,
          limit,
          pages: Math.ceil(result.total / limit),
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'INTERNAL_ERROR',
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @MessagePattern(KAFKA_TOPICS.AD_SEARCH)
  async handleAdSearch(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const {
      query,
      category,
      location,
      minPrice,
      maxPrice,
      page = 1,
      limit = 10,
    } = value;
    const correlationId = this.getCorrelationId(message);

    try {
      const filters = {
        category,
        location,
        minPrice,
        maxPrice,
      };

      const result = await this.adsService.searchAds(query, filters, page, limit);

      return {
        success: true,
        data: result.ads,
        pagination: {
          total: result.total,
          page,
          limit,
          pages: Math.ceil(result.total / limit),
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'INTERNAL_ERROR',
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @MessagePattern(KAFKA_TOPICS.AD_GET_NEARBY)
  async handleAdGetNearby(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const {
      latitude,
      longitude,
      maxDistance = 10000, // meters
      category,
      page = 1,
      limit = 10,
    } = value;
    const correlationId = this.getCorrelationId(message);

    try {
      const result = await this.adsService.getNearbyAds(
        latitude,
        longitude,
        maxDistance,
        category,
        page,
        limit,
      );

      return {
        success: true,
        data: result.ads,
        pagination: {
          total: result.total,
          page,
          limit,
          pages: Math.ceil(result.total / limit),
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'INTERNAL_ERROR',
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @MessagePattern(KAFKA_TOPICS.AD_UPDATE)
  async handleAdUpdate(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const adId = value?.adId;
    const userId = value?.userId;
    const updateData = value?.updateData;
    const correlationId = this.getCorrelationId(message);

    try {
      const updated = await this.adsService.updateAd(adId, userId, updateData);

      // Emit update event
      await this.adsService.emitAdUpdated(updated, correlationId);

      return {
        success: true,
        data: updated,
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'INTERNAL_ERROR',
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @MessagePattern(KAFKA_TOPICS.AD_DELETE)
  async handleAdDelete(@Payload() message: any, @Ctx() context: KafkaContext) {
    const value = this.getValue(message);
    const adId = value?.adId;
    const userId = value?.userId;
    const correlationId = this.getCorrelationId(message);

    try {
      await this.adsService.deleteAd(adId, userId);

      // Emit delete event
      await this.adsService.emitAdDeleted(adId, userId, correlationId);

      return {
        success: true,
        message: 'Ad deleted successfully',
        correlationId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        success: false,
        error: {
          message: error.message,
          code: error.code || 'INTERNAL_ERROR',
        },
        correlationId,
        timestamp: new Date().toISOString(),
      };
    }
  }
}

