import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type OutboxEventDocument = OutboxEvent & Document;

@Schema({ timestamps: { createdAt: 'createdAt', updatedAt: false } })
export class OutboxEvent {
  @Prop({ required: true, unique: true, index: true })
  eventId: string;

  @Prop({ required: true })
  topic: string;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  payload: any;

  @Prop({ required: true, enum: ['PENDING', 'PROCESSING', 'SENT', 'FAILED'], default: 'PENDING', index: true })
  status: string;

  @Prop({ default: 0 })
  retryCount: number;

  @Prop({ type: String, default: null })
  lastError: string | null;

  @Prop()
  createdAt: Date;

  @Prop({ type: Date, default: null })
  publishedAt: Date | null;
}

export const OutboxEventSchema = SchemaFactory.createForClass(OutboxEvent);
