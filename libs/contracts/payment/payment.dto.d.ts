export interface PaymentDto {
    paymentId: string;
    userId: string;
    amount: number;
    currency?: string;
    status?: string;
}
