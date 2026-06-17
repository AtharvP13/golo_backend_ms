export const KafkaTopics = {
  AD_CREATED: 'ad.created',
  AD_UPDATED: 'ad.updated',
  AD_DELETED: 'ad.deleted',
  AD_VIEWED: 'ad.viewed',
  USER_REGISTERED: 'user.registered',
  USER_LOGGED_IN: 'user.logged.in',
  PAYMENT_SUCCEEDED: 'payment.succeeded',
  ORDER_CREATED: 'order.created',
  ORDER_COMPLETED: 'order.completed',
} as const;

export type Topic = typeof KafkaTopics[keyof typeof KafkaTopics];

export interface EventMetadata {
  correlationId: string;
  timestamp: string;
  source: string;
  version: string;
}

export interface EventEnvelope<T> {
  metadata: EventMetadata;
  payload: T;
}

// Basic Payloads
export interface AdCreatedPayload {
  adId: string;
  merchantId: string;
  title: string;
}

export interface AdUpdatedPayload {
  adId: string;
  merchantId: string;
  changes: Record<string, any>;
}

export interface AdDeletedPayload {
  adId: string;
  merchantId: string;
}

export interface AdViewedPayload {
  adId: string;
  userId?: string;
  ipHash?: string;
}

export interface UserRegisteredPayload {
  userId: string;
  email: string;
  role: string;
}

export interface UserLoggedInPayload {
  userId: string;
  timestamp: string;
}

export interface PaymentSucceededPayload {
  paymentId: string;
  orderId: string;
  amount: number;
}

export interface OrderCreatedPayload {
  orderId: string;
  merchantId: string;
  customerId: string;
  total: number;
}

export interface OrderCompletedPayload {
  orderId: string;
  merchantId: string;
}

// Map Topic to Payload
export interface TopicPayloadMap {
  [KafkaTopics.AD_CREATED]: AdCreatedPayload;
  [KafkaTopics.AD_UPDATED]: AdUpdatedPayload;
  [KafkaTopics.AD_DELETED]: AdDeletedPayload;
  [KafkaTopics.AD_VIEWED]: AdViewedPayload;
  [KafkaTopics.USER_REGISTERED]: UserRegisteredPayload;
  [KafkaTopics.USER_LOGGED_IN]: UserLoggedInPayload;
  [KafkaTopics.PAYMENT_SUCCEEDED]: PaymentSucceededPayload;
  [KafkaTopics.ORDER_CREATED]: OrderCreatedPayload;
  [KafkaTopics.ORDER_COMPLETED]: OrderCompletedPayload;
}
