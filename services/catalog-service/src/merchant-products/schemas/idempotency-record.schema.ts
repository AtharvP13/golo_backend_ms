import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type IdempotencyRecordDocument = IdempotencyRecord & Document;

@Schema({ timestamps: true })
export class IdempotencyRecord {
  @Prop({ required: true, unique: true, index: true })
  idempotencyKey: string;

  @Prop({ required: true })
  serviceName: string;

  @Prop({ type: Object, required: false })
  result?: any;
  
  @Prop({ required: true, default: 'PROCESSED' })
  status: string;
}

export const IdempotencyRecordSchema = SchemaFactory.createForClass(IdempotencyRecord);
