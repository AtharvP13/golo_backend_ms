import { CurrentUser } from './auth/current-user';

export interface AuthClient {
  validateToken(token: string): Promise<CurrentUser>;
  getUser(token: string): Promise<CurrentUser>;
  hasRole(user: CurrentUser, role: string): boolean;
  hasPermission(user: CurrentUser, permission: string): boolean;
}

export class DefaultAuthClient implements AuthClient {
  async validateToken(token: string): Promise<CurrentUser> {
    throw new Error('AuthClient.validateToken must be implemented by the runtime auth adapter.');
  }

  async getUser(token: string): Promise<CurrentUser> {
    throw new Error('AuthClient.getUser must be implemented by the runtime auth adapter.');
  }

  hasRole(user: CurrentUser, role: string): boolean {
    return user.role === role;
  }

  hasPermission(user: CurrentUser, permission: string): boolean {
    return Boolean((user as any)?.permissions?.includes(permission));
  }
}

export const createAuthClient = (): AuthClient => new DefaultAuthClient();
