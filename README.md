---
title: Golo Backend
emoji: 🚀
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
---

# GOLO Backend Microservices

This repository contains the backend microservices for the GOLO application.

It is configured to run on Hugging Face Spaces using Docker Compose. The `docker-compose.yml` file is automatically detected by Hugging Face Spaces and runs the services without Kafka.

## Services
- `gateway` (Exposed externally on port `7860`)
- `auth-service`
- `users-service`
- `orders-service`
- `payments-service`
- `communications-service`
- `audit-logs-service`
- `redis`
- `mongodb`

## Environment Variables
Ensure you configure any required secrets like `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGINS`, etc. in the Hugging Face Spaces settings if the defaults are not enough.
