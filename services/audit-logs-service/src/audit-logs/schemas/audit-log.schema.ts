import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type EventLogDocument = EventLog & Document;

@Schema({ timestamps: { createdAt: 'recordedAt', updatedAt: false } })
export class EventLog {
  @Prop({ required: true, unique: true, index: true })
  eventId: string;

  @Prop({ required: true, index: true })
  correlationId: string;

  @Prop({ required: true, index: true })
  source: string;

  @Prop({ required: true, index: true })
  eventType: string;

  @Prop({ type: MongooseSchema.Types.Mixed })
  payload: any;

  @Prop({ index: true })
  emittedAt: Date;

  @Prop()
  recordedAt: Date;
}

export const EventLogSchema = SchemaFactory.createForClass(EventLog);
