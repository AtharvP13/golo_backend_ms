import { Injectable, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthContracts } from '@libs/auth/auth-contracts';
import { CurrentUser } from '@libs/auth/current-user';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') implements AuthContracts {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    super();
  }
  private readonly logger = new Logger(JwtAuthGuard.name);

  async validateToken(token: string): Promise<CurrentUser> {
    const normalized = token.startsWith('Bearer ') ? token.slice(7) : token;
    const payload = this.jwtService.verify(normalized, {
      secret: this.configService.get<string>('JWT_SECRET'),
    });

    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      name: payload.name,
    } satisfies CurrentUser;
  }

  async getCurrentUser(request: any): Promise<CurrentUser> {
    const authHeader = request?.headers?.authorization as string | undefined;
    if (authHeader) {
      return this.validateToken(authHeader);
    }

    return request?.user as CurrentUser | undefined;
  }

  async getUserRoles(request: any): Promise<string[]> {
    const user = await this.getCurrentUser(request);
    return user?.role ? [user.role] : [];
  }

  async hasRole(request: any, role: string): Promise<boolean> {
    const user = await this.getCurrentUser(request);
    return Boolean(user?.role === role || (user as any)?.roles?.includes(role));
  }

  async hasPermission(request: any, permission: string): Promise<boolean> {
    const user = await this.getCurrentUser(request);
    return Boolean((user as any)?.permissions?.includes(permission));
  }

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    
    this.logger.debug(`[JWT Guard] Authorization header: ${authHeader ? 'Present' : 'Missing'}`);
    
    if (authHeader) {
      const parts = authHeader.split(' ');
      if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
        this.logger.debug(`[JWT Guard] Token format valid (Bearer)`);
      } else {
        this.logger.warn(`[JWT Guard] Invalid token format: ${parts[0]}`);
      }
    }
    
    return super.canActivate(context);
  }

  handleRequest(err, user, info) {
    if (err) {
      this.logger.error(`[JWT Guard] Error: ${err.message}`);
      throw err;
    }
    
    if (!user) {
      this.logger.warn(`[JWT Guard] No user found. Info: ${info?.message}`);
      throw new UnauthorizedException('Authentication required');
    }
    
    this.logger.debug(`[JWT Guard] User authenticated: ${user.id}`);
    return user;
  }
}
