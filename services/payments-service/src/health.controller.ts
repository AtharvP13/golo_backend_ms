import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { RedisService } from './common/services/redis.service';
import { KafkaService } from './kafka/kafka.service';
import { Optional } from '@nestjs/common';

@Controller('health')
export class HealthController {
  constructor(
    @Optional() @InjectConnection() private readonly mongoConnection: Connection,
    @Optional() private readonly redisService: RedisService,
    @Optional() private readonly kafkaService: KafkaService,
  ) {}

  @Get('live')
  getLiveness() {
    return { status: 'UP', timestamp: new Date().toISOString() };
  }

  @Get('ready')
  async getReadiness() {
    const dependencies = {
      mongo: 'unknown',
      redis: 'unknown',
      kafka: 'unknown',
    };

    let isReady = true;

    if (this.mongoConnection) {
      const state = this.mongoConnection.readyState;
      dependencies.mongo = state === 1 ? 'connected' : 'disconnected';
      if (state !== 1) isReady = false;
    }

    if (this.redisService && this.redisService.isEnabled()) {
      const redisHealth = await this.redisService.healthCheck();
      dependencies.redis = redisHealth.connected ? 'connected' : 'disconnected';
      if (!redisHealth.connected) isReady = false;
    }

    if (this.kafkaService) {
      const kafkaConnected = await this.kafkaService.isConnected();
      dependencies.kafka = kafkaConnected ? 'connected' : 'disconnected';
      // We don't fail readiness for Kafka right now because it might be optional
    }

    return {
      status: isReady ? 'UP' : 'DOWN',
      timestamp: new Date().toISOString(),
      dependencies,
    };
  }
}
