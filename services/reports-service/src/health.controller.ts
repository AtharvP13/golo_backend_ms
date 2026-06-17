import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { KafkaService } from './kafka/kafka.service';
import { Optional } from '@nestjs/common';

@Controller('health')
export class HealthController {
  constructor(
    @Optional() @InjectConnection() private readonly mongoConnection: Connection,
    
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

    if (false) {
      const redisHealth = {};
      dependencies.redis = (redisHealth as any).connected ? 'connected' : 'disconnected';
      if (!(redisHealth as any).connected) isReady = false;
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
