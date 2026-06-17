# Production Infrastructure Guidelines

Based on your architectural choices, here is how the managed infrastructure components integrate into the GOLO microservices ecosystem.

## MongoDB Atlas
1. Create a MongoDB Atlas cluster (M30 or higher recommended for production).
2. Provision a database user for *each* microservice (e.g., `golo-orders-svc`, `golo-auth-svc`).
3. Store the individual connection strings in the Kubernetes Secret `golo-secrets`.
   ```bash
   kubectl create secret generic golo-secrets \\
     --from-literal=MONGODB_URI_AUTH="mongodb+srv://golo-auth-svc:<password>@cluster.mongodb.net/golo_auth" \\
     --from-literal=MONGODB_URI_ORDERS="mongodb+srv://golo-orders-svc:<password>@cluster.mongodb.net/golo_orders"
   ```

## Managed Kafka (Confluent Cloud or AWS MSK)
1. Provision a managed Kafka cluster.
2. In your `k8s/base/configmap.yaml`, update `KAFKA_BROKERS` to point to the remote bootstrap servers.
3. Update `golo-secrets` with the SASL/SCRAM credentials.
   ```bash
   kubectl create secret generic golo-secrets \\
     --from-literal=KAFKA_SASL_USERNAME="<api-key>" \\
     --from-literal=KAFKA_SASL_PASSWORD="<api-secret>"
   ```

## Observability (Jaeger, Prometheus, Grafana)
We recommend deploying the kube-prometheus-stack and Jaeger using Helm rather than raw manifests:

\`\`\`bash
# Install Prometheus & Grafana
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install monitoring prometheus-community/kube-prometheus-stack -n golo-backend

# Install Jaeger Operator
helm repo add jaegertracing https://jaegertracing.github.io/helm-charts
helm install jaeger jaegertracing/jaeger -n golo-backend
\`\`\`
