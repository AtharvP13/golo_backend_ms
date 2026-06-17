export interface MerchantDto {
  userId: string;
  storeName: string;
  storeEmail: string;
  gstNumber?: string;
  contactNumber?: string;
  storeCategory?: string;
  storeSubCategory?: string;
  storeLocation?: string;
  storeLocationLatitude?: number;
  storeLocationLongitude?: number;
  offerTemplate?: any;
  offerPromotionIds?: string[];
  nearbyOffersPrimaryUnsupported?: boolean;
  profilePhoto?: string;
  shopPhoto?: string;
  status: 'active' | 'inactive';
  emailNotifications?: boolean;
  orderNotifications?: boolean;
  promotionNotifications?: boolean;
  pushNotifications?: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface UpdateMerchantProfileDto {
  storeName?: string;
  storeEmail?: string;
  gstNumber?: string;
  contactNumber?: string;
  storeCategory?: string;
  storeSubCategory?: string;
  storeLocation?: string;
  profilePhoto?: string;
  shopPhoto?: string;
}

export interface UpdateStoreLocationDto {
  address: string;
  latitude: number;
  longitude: number;
}

export interface CreateMerchantProfileDto {
  userId: string;
  storeName: string;
  storeEmail: string;
  gstNumber?: string;
  contactNumber?: string;
  storeCategory?: string;
  storeSubCategory?: string;
  storeLocation?: string;
  storeLocationLatitude?: number;
  storeLocationLongitude?: number;
  status?: 'active' | 'inactive';
}

export interface UpdateMerchantNotificationSettingsDto {
  emailNotifications?: boolean;
  orderNotifications?: boolean;
  promotionNotifications?: boolean;
  pushNotifications?: boolean;
}
