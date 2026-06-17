import { Module } from '@nestjs/common';
import { MerchantDashboardController } from './merchant-dashboard.controller';
import { MerchantDashboardKafkaController } from './merchant-dashboard.kafka.controller';
import { MerchantDashboardService } from './merchant-dashboard.service';
import { RedisModule } from '../common/services/redis.module';
import { InternalHttpModule } from '../common/services/internal-http.module';

@Module({
  imports: [
    RedisModule,
    InternalHttpModule,
  ],
  controllers: [MerchantDashboardController, MerchantDashboardKafkaController],
  providers: [MerchantDashboardService],
})
export class MerchantDashboardModule {}
