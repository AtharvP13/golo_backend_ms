export interface MerchantCreatedEventV1 {
  eventVersion: 1;
  merchantId: string;
  storeName: string;
  storeEmail: string;
  storeCategory?: string;
  createdAt: string;
}
