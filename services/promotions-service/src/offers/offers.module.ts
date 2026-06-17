import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KafkaModule } from '../kafka/kafka.module';
import { RedisModule } from '../common/services/redis.module';

import { OfferPromotion, OfferPromotionSchema } from './schemas/offer-promotion.schema';
import { OfferLikeHistory, OfferLikeHistorySchema } from './schemas/offer-like-history.schema';
import { OffersController } from './offers.controller';
import { OffersService } from './offers.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: OfferPromotion.name, schema: OfferPromotionSchema },
      { name: OfferLikeHistory.name, schema: OfferLikeHistorySchema },
      ]),
    forwardRef(() => KafkaModule),
    RedisModule, // Cache offer listings, details, nearby offers
  ],
  controllers: [OffersController],
  providers: [OffersService],
  exports: [OffersService],
})
export class OffersModule {}

