export interface MerchantSuspendedEventV1 {
  eventVersion: 1;
  merchantId: string;
  suspendedAt: string;
  reason?: string;
}
