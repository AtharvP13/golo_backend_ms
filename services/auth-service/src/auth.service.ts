import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { JwtPayload } from '@libs/auth/jwt-payload';
import { UserCreatedEventV1 } from '@libs/events/v1/user-created.event';
import { UserRole } from '@libs/auth/role-mapping';
import { KafkaService } from './kafka.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel('AuthPilotUser') private readonly userModel: Model<any>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly kafkaService: KafkaService,
  ) {}

  async register(dto: { email: string; password: string }) {
    const existing = await this.userModel.findOne({ email: dto.email.toLowerCase() }).exec();
    if (existing) {
      throw new ConflictException('User already exists');
    }

    const password = await bcrypt.hash(dto.password, 10);
    const user = await this.userModel.create({
      email: dto.email.toLowerCase(),
      password,
      name: null,
      role: UserRole.USER,
      accountType: 'user',
      refreshTokens: [],
    });

    const event: UserCreatedEventV1 = {
      eventVersion: 1,
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      createdAt: new Date().toISOString(),
    };

    await this.kafkaService.emit('user.created.v1', event).catch(() => undefined);

    return {
      message: 'User registered successfully',
      user: { id: user._id.toString(), email: user.email, role: user.role },
    };
  }

  async login(dto: { email: string; password: string }) {
    const user = await this.userModel.findOne({ email: dto.email.toLowerCase() }).exec();
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = { sub: user._id.toString(), email: user.email, role: user.role };
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET') || 'dev-jwt-secret-change-this',
      expiresIn: this.configService.get('JWT_EXPIRATION') || '15m',
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET') || 'dev-jwt-refresh-secret-change-this',
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION') || '7d',
    });

    user.refreshTokens = [...new Set([...(user.refreshTokens || []), refreshToken])];
    await user.save();

    return {
      accessToken,
      refreshToken,
      user: { id: user._id.toString(), email: user.email, role: user.role },
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get('JWT_REFRESH_SECRET') || 'dev-jwt-refresh-secret-change-this',
      }) as JwtPayload;

      const user = await this.userModel.findById(payload.sub).exec();
      if (!user || !user.refreshTokens?.includes(refreshToken)) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const newPayload: JwtPayload = { sub: user._id.toString(), email: user.email, role: user.role };
      const accessToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get('JWT_SECRET') || 'dev-jwt-secret-change-this',
        expiresIn: this.configService.get('JWT_EXPIRATION') || '15m',
      });

      return { accessToken };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get('JWT_REFRESH_SECRET') || 'dev-jwt-refresh-secret-change-this',
      }) as JwtPayload;

      const user = await this.userModel.findById(payload.sub).exec();
      if (!user) {
        return { ok: true };
      }

      user.refreshTokens = (user.refreshTokens || []).filter((token: string) => token !== refreshToken);
      await user.save();

      return { ok: true };
    } catch (error) {
      return { ok: true };
    }
  }
}
