import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { KAFKA_TOPICS } from '../../users-service/src/common/constants/kafka-topics';
import { EventEnvelope } from '@golo/event-contracts';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name);
  private kafkaClient: ClientKafka | null = null;

  constructor(private configService: ConfigService) {
    this.initializeKafkaClient();
  }

  private initializeKafkaClient() {
    const kafkaConfig = this.configService.get('config.kafka');
    if (!kafkaConfig?.enabled) {
      this.logger.log('Kafka is disabled via ENABLE_KAFKA=false');
      this.kafkaClient = null;
      return;
    }
    if (!kafkaConfig.brokers || kafkaConfig.brokers.length === 0) {
      this.logger.error('Kafka is enabled but no brokers configured');
      this.kafkaClient = null;
      return;
    }
    const options: any = {
      client: {
        clientId: kafkaConfig.clientId,
        brokers: kafkaConfig.brokers,
        retry: { initialRetryTime: 300, retries: 8, maxRetryTime: 30000 },
        connectionTimeout: 5000,
        authenticationTimeout: 5000,
      },
      consumer: {
        groupId: kafkaConfig.groupId,
        allowAutoTopicCreation: true,
        sessionTimeout: 30000,
        rebalanceTimeout: 60000,
      },
      producer: {
        allowAutoTopicCreation: true,
        transactionTimeout: 30000,
      },
    };

    if (kafkaConfig.sasl?.username && kafkaConfig.sasl?.password) {
      options.client.sasl = {
        mechanism: kafkaConfig.sasl.mechanism || 'plain',
        username: kafkaConfig.sasl.username,
        password: kafkaConfig.sasl.password,
      };
      options.client.ssl = false;
    }
    this.kafkaClient = new ClientKafka(options);
  }

  async onModuleInit() {
    if (!this.kafkaClient) return;
    try {
      const topics = Object.values(KAFKA_TOPICS);
      topics.forEach(topic => this.kafkaClient.subscribeToResponseOf(topic));
      await this.kafkaClient.connect();
      this.logger.log('✅ Kafka client connected successfully');
    } catch (error) {
      this.logger.warn('Continuing without Kafka connection - some features may be limited');
    }
  }

  async onModuleDestroy() {
    if (this.kafkaClient) {
      try {
        await this.kafkaClient.close();
      } catch (error) {}
    }
  }

  async emit<T extends string>(topic: T, payload: any, correlationId?: string): Promise<void> {
    if (!this.kafkaClient) return;
    try {
      const metadata = {
        correlationId: correlationId || this.generateCorrelationId(),
        timestamp: new Date().toISOString(),
        source: this.configService.get('config.service.name') || 'unknown',
        version: "1"
      };

      const envelope: EventEnvelope<any> = { metadata, payload };
      const headers = { ...metadata };

      await this.kafkaClient.emit(topic, { value: envelope, headers }).toPromise();
    } catch (error: any) {
      this.logger.error(`Failed to emit to topic ${topic}: ${error.message}`);
    }
  }

  async send<T extends string>(topic: T, payload: any, correlationId?: string): Promise<any> {
    if (!this.kafkaClient) return null;
    try {
      const metadata = {
        correlationId: correlationId || this.generateCorrelationId(),
        timestamp: new Date().toISOString(),
        source: this.configService.get('config.service.name') || 'unknown',
        version: "1"
      };

      const envelope: EventEnvelope<any> = { metadata, payload };
      const headers = { ...metadata };

      return await this.kafkaClient.send(topic, { value: envelope, headers }).toPromise();
    } catch (error: any) {
      this.logger.error(`Failed to send to topic ${topic}: ${error.message}`);
      throw error;
    }
  }

  private generateCorrelationId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  getClient(): ClientKafka | null {
    return this.kafkaClient;
  }

  async isConnected(): Promise<boolean> {
    return !!this.kafkaClient;
  }
}
