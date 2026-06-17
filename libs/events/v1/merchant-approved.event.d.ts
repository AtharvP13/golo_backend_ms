export interface MerchantApprovedEventV1 {
    eventVersion: 1;
    merchantId: string;
    ownerId?: string;
    status?: string;
    approvedAt?: string;
}
