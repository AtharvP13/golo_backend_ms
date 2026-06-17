import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthContracts } from '@libs/auth/auth-contracts';
import { CurrentUser } from '@libs/auth/current-user';
import { JwtPayload } from '@libs/auth/jwt-payload';

@Injectable()
export class JwtAuthGuard implements CanActivate, AuthContracts {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    request.user = await this.getCurrentUser(request);
    return true;
  }

  async validateToken(token: string): Promise<CurrentUser> {
    const normalized = token.startsWith('Bearer ') ? token.slice(7) : token;
    const secret = this.configService.get<string>('JWT_SECRET');

    if (!secret) {
      throw new UnauthorizedException('JWT secret is not configured');
    }

    const payload = this.jwtService.verify<JwtPayload>(normalized, { secret });

    if (!payload?.sub) {
      throw new UnauthorizedException('Invalid JWT payload');
    }

    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      name: payload.name || payload.email,
    };
  }

  async getCurrentUser(request: any): Promise<CurrentUser> {
    const authHeader = request?.headers?.authorization as string | undefined;

    if (!authHeader) {
      throw new UnauthorizedException('Authentication required');
    }

    return this.validateToken(authHeader);
  }

  async getUserRoles(request: unknown): Promise<string[]> {
    const user = await this.getCurrentUser(request);
    return user.role ? [user.role] : [];
  }

  async hasRole(request: unknown, role: string): Promise<boolean> {
    const user = await this.getCurrentUser(request);
    return user.role === role;
  }

  async hasPermission(): Promise<boolean> {
    return false;
  }
}
