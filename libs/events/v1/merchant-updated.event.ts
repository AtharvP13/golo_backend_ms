export interface MerchantUpdatedEventV1 {
  eventVersion: 1;
  merchantId: string;
  storeName?: string;
  storeEmail?: string;
  storeCategory?: string;
  updatedAt: string;
}
