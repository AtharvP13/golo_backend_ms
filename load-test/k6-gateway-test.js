import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 50 },   // Smoke test phase
    { duration: '1m', target: 200 },   // Baseline load phase
    { duration: '2m', target: 500 },   // Stress testing phase
    { duration: '1m', target: 1000 },  // Peak traffic phase
    { duration: '1m', target: 0 },     // Scale down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.05'],                 // Max 5% failure rate during stress
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:4000';

export default function () {
  // Test the Dashboard Summary Endpoint (BFF -> Gateway -> 3 downstream services)
  // This heavily tests the InternalHttpService Circuit Breaker
  const res = http.get(`${BASE_URL}/merchant-dashboard/summary?merchantId=m123`);

  check(res, {
    'status is 200': (r) => r.status === 200,
    'circuit breaker handled gracefully': (r) => {
      // If the CB trips, it returns 200 with partial data rather than 500
      if (r.status === 200) {
        const body = JSON.parse(r.body);
        return body.success === true;
      }
      return false;
    },
  });

  sleep(Math.random() * 2 + 1); // Random sleep between 1s and 3s
}
