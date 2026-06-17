export interface RouteConfig {
  prefix: string;
  target: string;
  extracted: boolean;
}

export const gatewayRoutes: RouteConfig[] = [
  { prefix: '/api/auth', target: process.env.AUTH_SERVICE_URL || 'http://127.0.0.1:3101', extracted: true },
  { prefix: '/api/users', target: process.env.USER_SERVICE_URL || 'http://127.0.0.1:3103', extracted: true },
  { prefix: '/api/merchant/public', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/merchant/store-location', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/merchant/nearby', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/merchant/merchants', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/merchant/profile', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/merchant/notification-settings', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/merchant/internal/profiles', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/merchant/health', target: process.env.MERCHANT_SERVICE_URL || 'http://127.0.0.1:3102', extracted: true },
  { prefix: '/api/products', target: process.env.CATALOG_SERVICE_URL || 'http://127.0.0.1:3104', extracted: true },
  { prefix: '/api/merchant/products', target: process.env.CATALOG_SERVICE_URL || 'http://127.0.0.1:3104', extracted: true },
  { prefix: '/api/payments', target: process.env.PAYMENTS_SERVICE_URL || 'http://127.0.0.1:3105', extracted: true },
  { prefix: '/api/orders', target: process.env.ORDERS_SERVICE_URL || 'http://127.0.0.1:3106', extracted: true },
  { prefix: '/api/reviews', target: process.env.REVIEWS_SERVICE_URL || 'http://127.0.0.1:3107', extracted: true },
  { prefix: '/api/offers', target: process.env.PROMOTIONS_SERVICE_URL || 'http://127.0.0.1:3108', extracted: true },
  { prefix: '/api/vouchers', target: process.env.PROMOTIONS_SERVICE_URL || 'http://127.0.0.1:3108', extracted: true },
  { prefix: '/api/banners', target: process.env.PROMOTIONS_SERVICE_URL || 'http://127.0.0.1:3108', extracted: true },
  { prefix: '/api/chats', target: process.env.COMMUNICATIONS_SERVICE_URL || 'http://127.0.0.1:3109', extracted: true },
  { prefix: '/api/calls', target: process.env.COMMUNICATIONS_SERVICE_URL || 'http://127.0.0.1:3109', extracted: true },
  { prefix: '/api/admin/logs', target: process.env.AUDIT_LOGS_SERVICE_URL || 'http://127.0.0.1:3110', extracted: true },
  { prefix: '/api/ads', target: process.env.ADS_SERVICE_URL || 'http://127.0.0.1:3112', extracted: true },
  { prefix: '/api/merchant-dashboard', target: process.env.MERCHANT_BFF_URL || 'http://127.0.0.1:3113', extracted: true },
  { prefix: '/api/analytics', target: process.env.MERCHANT_BFF_URL || 'http://127.0.0.1:3113', extracted: true },
];
