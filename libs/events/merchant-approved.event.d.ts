export interface MerchantApprovedEvent {
    merchantId: string;
    ownerId?: string;
    status?: string;
    approvedAt?: string;
}
