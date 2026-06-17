export type AuthRole = 'USER' | 'MERCHANT' | 'ADMIN' | 'SUPPORT';

export const AUTH_ROLES = {
  USER: 'USER',
  MERCHANT: 'MERCHANT',
  ADMIN: 'ADMIN',
  SUPPORT: 'SUPPORT',
} as const;
