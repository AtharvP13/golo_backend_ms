import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Interval } from '@nestjs/schedule';
import { OutboxEvent, OutboxEventDocument } from './schemas/outbox.schema';
import { KafkaService } from '../kafka/kafka.service';

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);
  private isProcessing = false;

  constructor(
    @InjectModel(OutboxEvent.name) private outboxModel: Model<OutboxEventDocument>,
    private readonly kafkaService: KafkaService,
  ) {}

  @Interval(5000)
  async publishPendingEvents() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      while (true) {
        // Find one PENDING event and atomically move it to PROCESSING
        const event = await this.outboxModel.findOneAndUpdate(
          { status: 'PENDING' },
          { $set: { status: 'PROCESSING' } },
          { new: true, sort: { createdAt: 1 } }
        );

        if (!event) {
          break; // No more pending events
        }

        try {
          // Emit to Kafka
          await this.kafkaService.emit(event.topic, event.payload);

          // Mark SENT
          event.status = 'SENT';
          event.publishedAt = new Date();
          await event.save();
          
          this.logger.debug(`Published outbox event ${event.eventId} to topic ${event.topic}`);
        } catch (error) {
          // Increment retryCount, back to PENDING or FAILED
          event.retryCount += 1;
          event.lastError = error.message;

          if (event.retryCount > 10) {
            event.status = 'FAILED';
            this.logger.error(`Outbox event ${event.eventId} failed permanently after 10 retries.`);
          } else {
            event.status = 'PENDING';
            this.logger.warn(`Outbox event ${event.eventId} failed to publish. Retry ${event.retryCount}/10.`);
          }

          await event.save();
        }
      }
    } catch (err) {
      this.logger.error(`Error in outbox publisher loop: ${err.message}`);
    } finally {
      this.isProcessing = false;
    }
  }
}
