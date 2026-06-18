import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { KAFKA_TOPICS } from '../common/constants/kafka-topics';
import { EventEnvelope } from '@golo/event-contracts';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaService.name);
  private kafkaClient: ClientKafka | null = null;

  constructor(private configService: ConfigService) {
    this.initializeKafkaClient();
  }

  private initializeKafkaClient() {
    const enabled = this.configService.get<string>('ENABLE_KAFKA') === 'true';
    if (!enabled) {
      this.logger.log('Kafka is disabled via ENABLE_KAFKA=false');
      this.kafkaClient = null;
      return;
    }
    
    const brokersString = this.configService.get<string>('KAFKA_BROKERS') || 'localhost:9092';
    const brokers = brokersString.split(',').map(b => b.trim());
    const clientId = this.configService.get<string>('KAFKA_CLIENT_ID') || 'golo-backend';
    const groupId = (process.env.SERVICE_NAME || 'default') + '-' + (this.configService.get<string>('KAFKA_GROUP_ID') || 'consumer-group');

    if (!brokers || brokers.length === 0) {
      this.logger.error('Kafka is enabled but no brokers configured');
      this.kafkaClient = null;
      return;
    }
    const options: any = {
      client: {
        clientId: clientId,
        brokers: brokers,
        retry: { initialRetryTime: 300, retries: 8, maxRetryTime: 30000 },
        connectionTimeout: 5000,
        authenticationTimeout: 5000,
      },
      consumer: {
        groupId: groupId,
        allowAutoTopicCreation: true,
        sessionTimeout: 30000,
        rebalanceTimeout: 60000,
      },
      producer: {
        allowAutoTopicCreation: true,
        transactionTimeout: 30000,
      },
    };

    const saslUser = this.configService.get<string>('KAFKA_SASL_USERNAME');
    const saslPass = this.configService.get<string>('KAFKA_SASL_PASSWORD');
    if (saslUser && saslPass) {
      options.client.sasl = {
        mechanism: 'plain',
        username: saslUser,
        password: saslPass,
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
      let envelope: EventEnvelope<any>;
      if (payload && payload.metadata && payload.payload) {
        envelope = payload;
        // Merge correlationId if missing
        if (!envelope.metadata.correlationId) {
          envelope.metadata.correlationId = correlationId || this.generateCorrelationId();
        }
      } else {
        const metadata = {
          correlationId: correlationId || this.generateCorrelationId(),
          timestamp: new Date().toISOString(),
          source: process.env.SERVICE_NAME || 'unknown',
          version: "1"
        };
        envelope = { metadata, payload };
      }
      const headers = { ...envelope.metadata };
      
      await this.kafkaClient.emit(topic, envelope).toPromise();

    } catch (error: any) {
      this.logger.error(`Failed to emit to topic ${topic}: ${error.message}`);
    }
  }

  async send<T extends string>(topic: T, payload: any, correlationId?: string): Promise<any> {
    if (!this.kafkaClient) return null;
    try {
      let envelope: EventEnvelope<any>;
      if (payload && payload.metadata && payload.payload) {
        envelope = payload;
        if (!envelope.metadata.correlationId) {
          envelope.metadata.correlationId = correlationId || this.generateCorrelationId();
        }
      } else {
        const metadata = {
          correlationId: correlationId || this.generateCorrelationId(),
          timestamp: new Date().toISOString(),
          source: process.env.SERVICE_NAME || 'unknown',
          version: "1"
        };
        envelope = { metadata, payload };
      }
      const headers = { ...envelope.metadata };
      
      return await this.kafkaClient.send(topic, envelope).toPromise();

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
