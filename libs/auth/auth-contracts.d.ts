import { CurrentUser } from './current-user';
export interface AuthContracts {
    validateToken(token: string): Promise<CurrentUser>;
    getCurrentUser(request: unknown): Promise<CurrentUser>;
    getUserRoles(request: unknown): Promise<string[]>;
}
