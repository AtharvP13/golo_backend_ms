import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EventLog, EventLogDocument } from './schemas/audit-log.schema';

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(
    @InjectModel(EventLog.name) private eventLogModel: Model<EventLogDocument>,
  ) {}

  async logEvent(eventType: string, event: any) {
    const { metadata, payload } = event;
    const correlationId = metadata?.correlationId || 'unknown-corr-id';
    const eventId = metadata?.eventId || 'unknown-event-id';
    const source = metadata?.source || 'unknown-source';
    const emittedAt = metadata?.emittedAt ? new Date(metadata.emittedAt) : new Date();

    try {
      // Create immutable append-only record
      await this.eventLogModel.create({
        eventId,
        correlationId,
        source,
        eventType,
        payload,
        emittedAt,
      });

      this.logger.debug(`[${correlationId}] Recorded event ${eventType} from ${source}`);
    } catch (err) {
      if (err.code === 11000) {
        // Ignore duplicate events (same eventId) silently
        this.logger.warn(`[${correlationId}] Duplicate event ignored: ${eventId}`);
      } else {
        this.logger.error(`[${correlationId}] Failed to record event ${eventType}: ${err.message}`);
      }
    }
  }

  async getAllLogs(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;
    const [logs, total] = await Promise.all([
      this.eventLogModel.find().sort({ recordedAt: -1 }).skip(skip).limit(limit).exec(),
      this.eventLogModel.countDocuments(),
    ]);
    return { logs, total };
  }
}
