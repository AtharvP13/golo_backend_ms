import { Controller, Get, Param, Logger } from '@nestjs/common';
import { AdsService } from './ads.service';

@Controller('api/ads/internal')
export class AdsInternalController {
  private readonly logger = new Logger(AdsInternalController.name);

  constructor(private readonly adsService: AdsService) {}

  @Get('merchant-stats/:merchantId')
  async getMerchantStats(@Param('merchantId') merchantId: string) {
    try {
      return await this.adsService.getMerchantDashboardStats(merchantId);
    } catch (error) {
      this.logger.error(`Failed to fetch merchant stats: ${error.message}`);
      return { totalViews: 0, weeklyViews: 0 };
    }
  }

  @Get('merchant-device-breakdown/:merchantId')
  async getMerchantDeviceBreakdown(@Param('merchantId') merchantId: string) {
    try {
      return await this.adsService.getMerchantDeviceBreakdown(merchantId);
    } catch (error) {
      this.logger.error(`Failed to fetch merchant device breakdown: ${error.message}`);
      return [];
    }
  }

  @Get('merchant-top-regions/:merchantId')
  async getMerchantTopRegions(@Param('merchantId') merchantId: string) {
    try {
      return await this.adsService.getMerchantTopRegions(merchantId);
    } catch (error) {
      this.logger.error(`Failed to fetch merchant top regions: ${error.message}`);
      return [];
    }
  }
}
