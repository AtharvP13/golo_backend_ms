const fs = require('fs');
const path = require('path');

const services = [
  { name: 'gateway', port: 4000, replicas: 3 },
  { name: 'auth', port: 3101, replicas: 3 },
  { name: 'merchant', port: 3102, replicas: 2 },
  { name: 'users', port: 3103, replicas: 2 },
  { name: 'catalog', port: 3104, replicas: 3 },
  { name: 'payments', port: 3105, replicas: 3 },
  { name: 'orders', port: 3106, replicas: 3 },
  { name: 'reviews', port: 3107, replicas: 2 },
  { name: 'promotions', port: 3108, replicas: 2 },
  { name: 'communications', port: 3109, replicas: 2 },
  { name: 'audit-logs', port: 3110, replicas: 1 },
  { name: 'reports', port: 3111, replicas: 1 },
  { name: 'ads', port: 3112, replicas: 2 },
  { name: 'merchant-dashboard-bff', port: 3113, replicas: 2 },
];

const k8sDir = path.join(__dirname, '..', 'k8s');
const baseDir = path.join(k8sDir, 'base');
const appsDir = path.join(baseDir, 'apps');
const overlaysDir = path.join(k8sDir, 'overlays');

// Create directories
[k8sDir, baseDir, appsDir, path.join(overlaysDir, 'dev'), path.join(overlaysDir, 'prod')].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Base kustomization.yaml
fs.writeFileSync(path.join(baseDir, 'kustomization.yaml'), `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

namespace: golo-backend

resources:
  - namespace.yaml
  - configmap.yaml
  - ingress.yaml
${services.map(s => `  - apps/${s.name}`).join('\n')}
`);

// Base Namespace
fs.writeFileSync(path.join(baseDir, 'namespace.yaml'), `apiVersion: v1
kind: Namespace
metadata:
  name: golo-backend
`);

// Base ConfigMap (Placeholders for managed services)
fs.writeFileSync(path.join(baseDir, 'configmap.yaml'), `apiVersion: v1
kind: ConfigMap
metadata:
  name: golo-config
data:
  KAFKA_BROKERS: "kafka.managed.example.com:9092"
  REDIS_HOST: "redis.managed.example.com"
  OTEL_EXPORTER_OTLP_ENDPOINT: "http://jaeger-collector.observability.svc.cluster.local:4318/v1/traces"
`);

// Base Ingress
fs.writeFileSync(path.join(baseDir, 'ingress.yaml'), `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: golo-ingress
  annotations:
    kubernetes.io/ingress.class: "nginx"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
spec:
  rules:
    - host: api.golo.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: golo-gateway
                port:
                  number: 4000
`);

// Generate Apps
services.forEach(svc => {
  const svcDir = path.join(appsDir, svc.name);
  if (!fs.existsSync(svcDir)) fs.mkdirSync(svcDir);

  const isGateway = svc.name === 'gateway';

  // Deployment
  const deployment = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: golo-${svc.name}
spec:
  replicas: ${svc.replicas}
  selector:
    matchLabels:
      app: golo-${svc.name}
  template:
    metadata:
      labels:
        app: golo-${svc.name}
    spec:
      containers:
        - name: golo-${svc.name}
          image: ghcr.io/golo/golo-${svc.name}:latest
          imagePullPolicy: Always
          ports:
            - containerPort: ${svc.port}
          envFrom:
            - configMapRef:
                name: golo-config
          env:
            - name: PORT
              value: "${svc.port}"
            - name: SERVICE_NAME
              value: "golo-${svc.name}"
            - name: MONGODB_URI
              valueFrom:
                secretKeyRef:
                  name: golo-secrets
                  key: MONGODB_URI_${svc.name.toUpperCase().replace(/-/g, '_')}
          resources:
            requests:
              cpu: "100m"
              memory: "256Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
          livenessProbe:
            httpGet:
              path: /health
              port: ${svc.port}
            initialDelaySeconds: 30
            periodSeconds: 10
            timeoutSeconds: 5
            failureThreshold: 3
          readinessProbe:
            httpGet:
              path: /health
              port: ${svc.port}
            initialDelaySeconds: 15
            periodSeconds: 5
            timeoutSeconds: 3
            failureThreshold: 3
`;
  fs.writeFileSync(path.join(svcDir, 'deployment.yaml'), deployment);

  // Service
  const service = `apiVersion: v1
kind: Service
metadata:
  name: golo-${svc.name}
spec:
  selector:
    app: golo-${svc.name}
  ports:
    - protocol: TCP
      port: ${svc.port}
      targetPort: ${svc.port}
  type: ${isGateway ? 'ClusterIP' : 'ClusterIP'}
`;
  fs.writeFileSync(path.join(svcDir, 'service.yaml'), service);

  // HPA
  const hpa = `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: golo-${svc.name}-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: golo-${svc.name}
  minReplicas: ${svc.replicas}
  maxReplicas: ${svc.replicas * 3}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
`;
  fs.writeFileSync(path.join(svcDir, 'hpa.yaml'), hpa);

  // Kustomization
  fs.writeFileSync(path.join(svcDir, 'kustomization.yaml'), `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
  - service.yaml
  - hpa.yaml
`);
});

// Overlays (Dev)
fs.writeFileSync(path.join(overlaysDir, 'dev', 'kustomization.yaml'), `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
bases:
  - ../../base
namePrefix: dev-
`);

// Overlays (Prod)
fs.writeFileSync(path.join(overlaysDir, 'prod', 'kustomization.yaml'), `apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
bases:
  - ../../base
namePrefix: prod-
patchesStrategicMerge:
  - prod-replicas.yaml
`);

// Prod patch example
fs.writeFileSync(path.join(overlaysDir, 'prod', 'prod-replicas.yaml'), `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: golo-gateway-hpa
spec:
  minReplicas: 5
  maxReplicas: 20
`);

console.log('K8s manifests generated successfully.');
