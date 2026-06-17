export interface PaymentCompletedEventV1 {
    eventVersion: 1;
    paymentId: string;
    userId: string;
    status?: string;
    amount?: number;
    completedAt?: string;
}
