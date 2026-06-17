export interface PaymentCompletedEvent {
    paymentId: string;
    userId: string;
    status?: string;
    amount?: number;
    completedAt?: string;
}
