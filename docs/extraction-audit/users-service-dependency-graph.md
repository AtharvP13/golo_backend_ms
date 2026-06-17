# Users Service Dependency Graph

## Target ownership

```text
users-service
  owns users collection
  owns user profile/settings/metadata APIs
  publishes user.created / user.updated / user.deleted
```

## Runtime dependencies

```text
Gateway
  -> users-service when USER_ROUTING_ENABLED=true
  -> monolith when USER_ROUTING_ENABLED=false

users-service
  -> MongoDB users collection
  -> JWT shared secret for protected profile route
  -> Kafka brokers when ENABLE_KAFKA=true
```

## Dependencies intentionally not owned by users-service

```text
Auth/session
  -> auth-service

Merchant profile
  -> merchant-service

Merchant products / offers / banners / reports / analytics
  -> monolith or future dedicated services

Payments
  -> payments boundary / monolith until extracted
```

## Event flow

```text
users-service
  user.created
  user.updated
  user.deleted
    -> Kafka
```
