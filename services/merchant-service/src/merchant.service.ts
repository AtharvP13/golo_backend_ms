import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { MerchantDocument } from './merchant.schema';
import {
  CreateMerchantProfileDto,
  MerchantDto,
  UpdateMerchantNotificationSettingsDto,
  UpdateMerchantProfileDto,
  UpdateStoreLocationDto,
} from '@libs/contracts/merchant/merchant.dto';

@Injectable()
export class MerchantService {
  constructor(
    @InjectModel('Merchant') private readonly merchantModel: Model<MerchantDocument>,
  ) {}

  async getMerchantById(id: string): Promise<MerchantDto> {
    const merchant = await this.merchantModel.findOne({ userId: id }).lean().exec();
    if (!merchant) {
      if (isValidObjectId(id)) {
        const merchantById = await this.merchantModel.findById(id).lean().exec();
        if (merchantById) {
          return this.mapToDto(merchantById);
        }
      }
      throw new NotFoundException('Merchant not found');
    }
    return this.mapToDto(merchant);
  }

  async createMerchantProfile(payload: CreateMerchantProfileDto): Promise<any> {
    if (!payload?.userId) {
      throw new BadRequestException('User ID is required');
    }
    if (!payload.storeName?.trim()) {
      throw new BadRequestException('Store name is required');
    }
    if (!payload.storeEmail?.trim()) {
      throw new BadRequestException('Store email is required');
    }

    const latitude = payload.storeLocationLatitude;
    const longitude = payload.storeLocationLongitude;

    if (
      latitude !== undefined &&
      (!Number.isFinite(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90)
    ) {
      throw new BadRequestException('Latitude must be between -90 and 90');
    }

    if (
      longitude !== undefined &&
      (!Number.isFinite(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180)
    ) {
      throw new BadRequestException('Longitude must be between -180 and 180');
    }

    const merchant = await this.merchantModel.findOneAndUpdate(
      { userId: payload.userId },
      {
        $setOnInsert: {
          userId: payload.userId,
          createdAt: new Date(),
        },
        $set: {
          storeName: payload.storeName.trim(),
          storeEmail: payload.storeEmail.trim(),
          gstNumber: payload.gstNumber?.trim() || undefined,
          contactNumber: payload.contactNumber?.trim() || undefined,
          storeCategory: payload.storeCategory?.trim() || undefined,
          storeSubCategory: payload.storeSubCategory?.trim() || undefined,
          storeLocation: payload.storeLocation?.trim() || undefined,
          storeLocationLatitude: latitude === undefined ? undefined : Number(latitude),
          storeLocationLongitude: longitude === undefined ? undefined : Number(longitude),
          status: payload.status || 'active',
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    return {
      success: true,
      message: 'Merchant profile provisioned successfully',
      data: this.mapToDto(merchant),
    };
  }

  async getStoreLocation(userId: string): Promise<any> {
    const merchant = await this.merchantModel.findOne({ userId }).exec();
    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    return {
      success: true,
      data: {
        address: merchant.storeLocation || null,
        latitude: merchant.storeLocationLatitude || null,
        longitude: merchant.storeLocationLongitude || null,
      },
    };
  }

  async updateStoreLocation(userId: string, locationData: UpdateStoreLocationDto): Promise<any> {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    if (
      typeof locationData.latitude !== 'number' ||
      typeof locationData.longitude !== 'number'
    ) {
      throw new BadRequestException('Invalid coordinates');
    }

    if (locationData.latitude < -90 || locationData.latitude > 90) {
      throw new BadRequestException('Latitude must be between -90 and 90');
    }

    if (locationData.longitude < -180 || locationData.longitude > 180) {
      throw new BadRequestException('Longitude must be between -180 and 180');
    }

    if (!locationData.address?.trim()) {
      throw new BadRequestException('Address cannot be empty');
    }

    const merchant = await this.merchantModel.findOneAndUpdate(
      { userId },
      {
        $set: {
          storeLocation: locationData.address.trim(),
          storeLocationLatitude: locationData.latitude,
          storeLocationLongitude: locationData.longitude,
          updatedAt: new Date(),
        },
      },
      { new: true, runValidators: true },
    );

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    return {
      success: true,
      data: {
        address: merchant.storeLocation,
        latitude: merchant.storeLocationLatitude,
        longitude: merchant.storeLocationLongitude,
        updatedAt: merchant.updatedAt,
      },
    };
  }

  async updateMerchantProfile(userId: string, updateData: UpdateMerchantProfileDto): Promise<any> {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    const allowedUpdates: Record<string, unknown> = {};

    if (updateData.storeName) allowedUpdates.storeName = updateData.storeName.trim();
    if (updateData.storeEmail) allowedUpdates.storeEmail = updateData.storeEmail.trim();
    if (updateData.gstNumber) allowedUpdates.gstNumber = updateData.gstNumber.trim();
    if (updateData.contactNumber) allowedUpdates.contactNumber = updateData.contactNumber.trim();
    if (updateData.storeCategory) allowedUpdates.storeCategory = updateData.storeCategory.trim();
    if (updateData.storeSubCategory) allowedUpdates.storeSubCategory = updateData.storeSubCategory.trim();
    if (updateData.storeLocation) allowedUpdates.storeLocation = updateData.storeLocation.trim();
    if (updateData.profilePhoto) allowedUpdates.profilePhoto = updateData.profilePhoto;
    if (updateData.shopPhoto) allowedUpdates.shopPhoto = updateData.shopPhoto;

    allowedUpdates.updatedAt = new Date();

    const merchant = await this.merchantModel.findOneAndUpdate(
      { userId },
      { $set: allowedUpdates },
      { new: true, runValidators: true },
    );

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    return {
      success: true,
      message: 'Merchant profile updated successfully',
      data: this.mapToDto(merchant),
    };
  }

  async updateNotificationSettings(
    userId: string,
    settings: UpdateMerchantNotificationSettingsDto,
  ): Promise<any> {
    if (!userId) {
      throw new BadRequestException('User ID is required');
    }

    const allowedSettings: Record<string, boolean> = {};

    if (typeof settings.emailNotifications === 'boolean') {
      allowedSettings.emailNotifications = settings.emailNotifications;
    }
    if (typeof settings.orderNotifications === 'boolean') {
      allowedSettings.orderNotifications = settings.orderNotifications;
    }
    if (typeof settings.promotionNotifications === 'boolean') {
      allowedSettings.promotionNotifications = settings.promotionNotifications;
    }
    if (typeof settings.pushNotifications === 'boolean') {
      allowedSettings.pushNotifications = settings.pushNotifications;
    }

    const merchant = await this.merchantModel.findOneAndUpdate(
      { userId },
      { $set: { ...allowedSettings, updatedAt: new Date() } },
      { new: true, runValidators: true },
    );

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    return {
      success: true,
      message: 'Notification settings updated successfully',
      data: {
        emailNotifications: merchant.emailNotifications ?? true,
        orderNotifications: merchant.orderNotifications ?? true,
        promotionNotifications: merchant.promotionNotifications ?? true,
        pushNotifications: merchant.pushNotifications ?? true,
      },
    };
  }

  async getNearbyMerchants(latitude: number, longitude: number, radiusKm = 10): Promise<any> {
    if (!latitude || !longitude) {
      throw new BadRequestException('Latitude and longitude are required');
    }

    const merchants = await this.merchantModel.find({
      storeLocationLatitude: { $exists: true, $ne: null },
      storeLocationLongitude: { $exists: true, $ne: null },
    });

    const nearbyMerchants = merchants.filter((merchant) => {
      const lat1 = latitude;
      const lon1 = longitude;
      const lat2 = merchant.storeLocationLatitude!;
      const lon2 = merchant.storeLocationLongitude!;

      // Haversine formula
      const R = 6371; // Earth's radius in km
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLon = ((lon2 - lon1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      return distance <= radiusKm;
    });

    return {
      success: true,
      data: nearbyMerchants.map((m) => ({
        merchantId: m.userId,
        storeName: m.storeName,
        address: m.storeLocation,
        latitude: m.storeLocationLatitude,
        longitude: m.storeLocationLongitude,
      })),
    };
  }

  async getPublicMerchantProfile(merchantId: string): Promise<any> {
    if (!merchantId) {
      throw new BadRequestException('Merchant ID is required');
    }

    const merchant = await this.merchantModel.findOne({ userId: merchantId }).lean().exec();
    if (!merchant) {
      throw new NotFoundException('Merchant profile not found');
    }

    return {
      success: true,
      data: {
        id: merchant.userId,
        name: merchant.storeName,
        email: merchant.storeEmail,
        accountType: 'merchant',
        profilePhoto: merchant.profilePhoto || '',
        profile: {
          phone: merchant.contactNumber || '',
          address: merchant.storeLocation || '',
          interests: [merchant.storeCategory, merchant.storeSubCategory].filter(Boolean),
        },
        averageRating: null,
        totalReviews: null,
        merchantProfile: this.mapToDto(merchant),
      },
    };
  }

  async getPublicStoreLocation(merchantId: string): Promise<any> {
    const merchant = await this.merchantModel.findOne({ userId: merchantId }).lean().exec();
    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    return {
      success: true,
      data: {
        address: merchant.storeLocation || null,
        latitude: merchant.storeLocationLatitude || null,
        longitude: merchant.storeLocationLongitude || null,
      },
    };
  }

  async getInternalProfileByUserId(userId: string): Promise<any> {
    const merchant = await this.merchantModel.findOne({ userId }).lean().exec();
    if (!merchant) return null;
    return this.mapToDto(merchant);
  }

  async getInternalBulkProfiles(userIds: string[]): Promise<any[]> {
    const merchants = await this.merchantModel.find({ userId: { $in: userIds } }).lean().exec();
    return merchants.map(m => this.mapToDto(m));
  }


  private mapToDto(merchant: any): MerchantDto {
    return {
      userId: merchant.userId,
      storeName: merchant.storeName,
      storeEmail: merchant.storeEmail,
      gstNumber: merchant.gstNumber,
      contactNumber: merchant.contactNumber,
      storeCategory: merchant.storeCategory,
      storeSubCategory: merchant.storeSubCategory,
      storeLocation: merchant.storeLocation,
      storeLocationLatitude: merchant.storeLocationLatitude,
      storeLocationLongitude: merchant.storeLocationLongitude,
      offerTemplate: merchant.offerTemplate,
      offerPromotionIds: merchant.offerPromotionIds,
      nearbyOffersPrimaryUnsupported: merchant.nearbyOffersPrimaryUnsupported,
      profilePhoto: merchant.profilePhoto,
      shopPhoto: merchant.shopPhoto,
      status: merchant.status,
      emailNotifications: merchant.emailNotifications,
      orderNotifications: merchant.orderNotifications,
      promotionNotifications: merchant.promotionNotifications,
      pushNotifications: merchant.pushNotifications,
    };
  }
}
