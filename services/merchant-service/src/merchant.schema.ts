import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type MerchantDocument = Merchant & Document;

@Schema({ timestamps: true, collection: 'merchants' })
export class Merchant {
  @Prop({ required: true, unique: true })
  userId: string;

  @Prop({ required: true })
  storeName: string;

  @Prop({ required: true })
  storeEmail: string;

  @Prop()
  gstNumber?: string;

  @Prop()
  contactNumber?: string;

  @Prop()
  storeCategory?: string;

  @Prop()
  storeSubCategory?: string;

  @Prop()
  storeLocation?: string;

  @Prop({ type: Number })
  storeLocationLatitude?: number;

  @Prop({ type: Number })
  storeLocationLongitude?: number;

  @Prop({ type: Object, default: null })
  offerTemplate?: any;

  @Prop({ type: [String], default: [] })
  offerPromotionIds?: string[];

  @Prop({ default: false })
  nearbyOffersPrimaryUnsupported?: boolean;

  @Prop()
  profilePhoto?: string;

  @Prop()
  shopPhoto?: string;

  @Prop({ default: 'active' })
  status: 'active' | 'inactive';

  @Prop({ default: true })
  emailNotifications?: boolean;

  @Prop({ default: true })
  orderNotifications?: boolean;

  @Prop({ default: true })
  promotionNotifications?: boolean;

  @Prop({ default: true })
  pushNotifications?: boolean;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;
}

export const MerchantSchema = SchemaFactory.createForClass(Merchant);

MerchantSchema.index({ userId: 1 }, { unique: true });
MerchantSchema.index({ storeEmail: 1 });
