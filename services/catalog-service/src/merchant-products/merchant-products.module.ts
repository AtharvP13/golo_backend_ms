import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KafkaModule } from '../kafka/kafka.module';
import { RedisModule } from '../common/services/redis.module';
import {
  MerchantProduct,
  MerchantProductSchema,
} from './schemas/merchant-product.schema';
import { MerchantProductsController } from './merchant-products.controller';
import { MerchantProductsService } from './merchant-products.service';
import { IdempotencyRecord, IdempotencyRecordSchema } from './schemas/idempotency-record.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MerchantProduct.name, schema: MerchantProductSchema },
      { name: IdempotencyRecord.name, schema: IdempotencyRecordSchema },
    ]),
    KafkaModule,
    RedisModule, // Cache merchant product listings, inventory
  ],
  controllers: [MerchantProductsController],
  providers: [MerchantProductsService],
  exports: [MerchantProductsService],
})
export class MerchantProductsModule {}
