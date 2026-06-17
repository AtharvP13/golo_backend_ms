import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { MerchantService } from './merchant.service';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { CurrentUser } from './common/decorators/current-user.decorator';
import { CurrentUser as SharedCurrentUser } from '@libs/auth/current-user';
import {
  CreateMerchantProfileDto,
  UpdateMerchantNotificationSettingsDto,
  UpdateMerchantProfileDto,
  UpdateStoreLocationDto,
} from '@libs/contracts/merchant/merchant.dto';

@Controller()
export class MerchantController {
  constructor(private readonly merchantService: MerchantService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'merchant-service', timestamp: new Date().toISOString() };
  }

  // Public: Get merchant profile by ID (uses composition)
  @Get('public/:merchantId/profile')
  async getPublicMerchantProfile(@Param('merchantId') merchantId: string) {
    return this.merchantService.getPublicMerchantProfile(merchantId);
  }

  // Public: Get merchant store location by ID
  @Get('public/:merchantId/store-location')
  async getPublicStoreLocation(@Param('merchantId') merchantId: string) {
    return this.merchantService.getPublicStoreLocation(merchantId);
  }

  // Protected: Get current merchant's store location
  @Get('store-location')
  @UseGuards(JwtAuthGuard)
  async getStoreLocation(@CurrentUser() user: SharedCurrentUser) {
    if (!user) {
      throw new BadRequestException('User authentication required');
    }
    return this.merchantService.getStoreLocation(user.id);
  }

  @Put('store-location')
  @UseGuards(JwtAuthGuard)
  async updateStoreLocation(
    @CurrentUser() user: SharedCurrentUser,
    @Body() locationData: UpdateStoreLocationDto,
  ) {
    if (!user) {
      throw new BadRequestException('User authentication required');
    }
    return this.merchantService.updateStoreLocation(user.id, locationData);
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard)
  async updateMerchantProfile(
    @CurrentUser() user: SharedCurrentUser,
    @Body() updateData: UpdateMerchantProfileDto,
  ) {
    if (!user) {
      throw new BadRequestException('User authentication required');
    }
    return this.merchantService.updateMerchantProfile(user.id, updateData);
  }

  @Post('notification-settings')
  @UseGuards(JwtAuthGuard)
  async updateNotificationSettings(
    @CurrentUser() user: SharedCurrentUser,
    @Body() settings: UpdateMerchantNotificationSettingsDto,
  ) {
    if (!user) {
      throw new BadRequestException('User authentication required');
    }
    return this.merchantService.updateNotificationSettings(user.id, settings);
  }

  // Protected: Get nearby merchants
  @Get('nearby')
  @UseGuards(JwtAuthGuard)
  async getNearbyMerchants(
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
    @Query('radius') radius?: string,
  ) {
    const latitude = lat ? Number(lat) : undefined;
    const longitude = lng ? Number(lng) : undefined;
    const radiusKm = radius ? Number(radius) : 10;

    if (latitude === undefined || longitude === undefined) {
      throw new BadRequestException('Latitude and longitude are required');
    }

    return this.merchantService.getNearbyMerchants(latitude, longitude, radiusKm);
  }

  // Public/Protected: Lookup by ID
  @Get('merchants/:id')
  async getMerchantById(@Param('id') id: string) {
    return this.merchantService.getMerchantById(id);
  }

  @Post('internal/profiles')
  async createMerchantProfile(@Body() payload: CreateMerchantProfileDto) {
    return this.merchantService.createMerchantProfile(payload);
  }

  @Get('internal/profiles/user/:userId')
  async getInternalProfileByUserId(@Param('userId') userId: string) {
    return this.merchantService.getInternalProfileByUserId(userId);
  }

  @Post('internal/profiles/bulk')
  async getInternalBulkProfiles(@Body('userIds') userIds: string[]) {
    return this.merchantService.getInternalBulkProfiles(userIds);
  }


}
