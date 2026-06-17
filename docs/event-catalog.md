# Golo Event Catalog

This document details the Kafka events produced and consumed by the extracted microservices.

## Promotions Service

### Produced Events

#### `voucher.claimed.v1`
- **Producer**: `promotions-service`
- **Trigger**: When a user successfully claims a voucher.
- **Payload**:
  ```json
  {
    "voucherId": "string",
    "userId": "string",
    "merchantId": "string",
    "offerId": "string",
    "status": "string",
    "timestamp": "ISO8601"
  }
  ```

## Orders Service

### Consumed Events

#### `voucher.claimed.v1`
- **Consumer**: `orders-service`
- **Action**: Creates a corresponding order using the Saga pattern to ensure cross-service consistency.

### Produced Events

#### `order.status.updated.v1`
- **Producer**: `orders-service`
- **Trigger**: When an order changes state (e.g., PENDING -> COMPLETED).
- **Payload**:
  ```json
  {
    "orderId": "string",
    "userId": "string",
    "merchantId": "string",
    "status": "string",
    "totalAmount": "number",
    "timestamp": "ISO8601"
  }
  ```

## Payments Service

### Produced Events

#### `payment.succeeded.v1` / `payment.failed.v1`
- **Producer**: `payments-service`
- **Trigger**: When a Stripe payment intent succeeds or fails.
- **Payload**:
  ```json
  {
    "paymentId": "string",
    "orderId": "string",
    "amount": "number",
    "status": "string"
  }
  ```

## Merchant Service

### Produced Events

#### `merchant.profile.updated.v1`
- **Producer**: `merchant-service`
- **Trigger**: When a merchant updates their store profile.
- **Payload**:
  ```json
  {
    "merchantId": "string",
    "storeName": "string",
    "timestamp": "ISO8601"
  }
  ```

#### `merchant.location.updated.v1`
- **Producer**: `merchant-service`
- **Trigger**: When a merchant updates their store coordinates.
- **Payload**:
  ```json
  {
    "merchantId": "string",
    "latitude": "number",
    "longitude": "number",
    "timestamp": "ISO8601"
  }
  ```

## Catalog Service

### Produced Events

#### `merchant.product.created.v1`
- **Producer**: `catalog-service`
- **Trigger**: When a new product is added to the catalog.
- **Payload**:
  ```json
  {
    "productId": "string",
    "merchantId": "string",
    "timestamp": "ISO8601"
  }
  ```

## Users Service

### Produced Events

#### `user.registered.v1`
- **Producer**: `users-service`
- **Trigger**: When a new user registers on the platform.
- **Payload**:
  ```json
  {
    "userId": "string",
    "email": "string",
    "role": "string",
    "timestamp": "ISO8601"
  }
  ```

## Reviews Service

### Produced Events

#### `review.status.updated.v1`
- **Producer**: `reviews-service`
- **Trigger**: When a review is created or updated.
- **Payload**:
  ```json
  {
    "reviewId": "string",
    "orderId": "string",
    "merchantId": "string",
    "rating": "number",
    "timestamp": "ISO8601"
  }
  ```
