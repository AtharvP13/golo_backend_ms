export type AuthPermission =
  | 'auth:login'
  | 'auth:register'
  | 'auth:refresh'
  | 'auth:logout'
  | 'auth:validate'
  | 'auth:manage-users';

export const AUTH_PERMISSIONS = {
  LOGIN: 'auth:login',
  REGISTER: 'auth:register',
  REFRESH: 'auth:refresh',
  LOGOUT: 'auth:logout',
  VALIDATE: 'auth:validate',
  MANAGE_USERS: 'auth:manage-users',
} as const;
