import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KafkaModule } from '../kafka/kafka.module';
import { InternalHttpModule } from '../common/services/internal-http.module';

import {
  BannerPromotion,
  BannerPromotionSchema,
} from './schemas/banner-promotion.schema';
import { BannersController } from './banners.controller';
import { BannersService } from './banners.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BannerPromotion.name, schema: BannerPromotionSchema },
    ]),
    forwardRef(() => KafkaModule),
    InternalHttpModule,
  ],
  controllers: [BannersController],
  providers: [BannersService],
  exports: [BannersService],
})
export class BannersModule {}
