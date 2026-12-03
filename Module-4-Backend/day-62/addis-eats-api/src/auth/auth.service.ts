import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { SEEDED_USERS, USER_ROLES, type User, type UserRole } from './user.js';

const SEEDED_PASSWORDS: Record<string, string> = {
  'admin@addiseats.test': 'admin-password',
  'staff@addiseats.test': 'staff-password',
  'owner@addiseats.test': 'owner-password',
  'customer1@addiseats.test': 'customer1-password',
  'customer2@addiseats.test': 'customer2-password',
};

type JwtPayload = {
  sub: string;
  roles: UserRole[];
  restaurantId?: number;
  iat: number;
  exp: number;
};

@Injectable()
export class AuthService {
  login(email: string, password: string): { accessToken: string; user: User } {
    const user = SEEDED_USERS.find((seededUser) => seededUser.email === email);
    if (!user || SEEDED_PASSWORDS[email] !== password) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      accessToken: this.createAccessToken(user),
      user: { ...user, roles: [...user.roles] },
    };
  }

  createAccessToken(user: User): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: JwtPayload = {
      sub: user.id,
      roles: user.roles,
      ...(user.restaurantId === undefined
        ? {}
        : { restaurantId: user.restaurantId }),
      iat: now,
      exp: now + 60 * 60,
    };
    const header = encodeJson({ alg: 'HS256', typ: 'JWT' });
    const body = encodeJson(payload);
    const unsignedToken = `${header}.${body}`;
    return `${unsignedToken}.${this.sign(unsignedToken).toString('base64url')}`;
  }

  verifyAccessToken(token: string): User {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Invalid bearer token');
    }

    let header: unknown;
    let payload: unknown;
    try {
      header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
      payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    } catch {
      throw new UnauthorizedException('Invalid bearer token');
    }

    if (
      !isRecord(header) ||
      header.alg !== 'HS256' ||
      !isRecord(payload) ||
      !isJwtPayload(payload)
    ) {
      throw new UnauthorizedException('Invalid bearer token');
    }

    const expectedSignature = this.sign(`${parts[0]}.${parts[1]}`);
    const receivedSignature = Buffer.from(parts[2], 'base64url');
    if (
      receivedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      throw new UnauthorizedException('Invalid bearer token');
    }

    if (payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Bearer token has expired');
    }

    const user = SEEDED_USERS.find((seededUser) => seededUser.id === payload.sub);
    if (!user) {
      throw new UnauthorizedException('Invalid bearer token');
    }
    return { ...user, roles: [...payload.roles] };
  }

  private sign(value: string): Buffer {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new InternalServerErrorException('JWT_SECRET is not configured');
    }
    return createHmac('sha256', secret).update(value).digest();
  }
}

function encodeJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isJwtPayload(value: Record<string, unknown>): value is JwtPayload {
  return (
    typeof value.sub === 'string' &&
    Array.isArray(value.roles) &&
    value.roles.every(
      (role): role is UserRole =>
        typeof role === 'string' &&
        (USER_ROLES as readonly string[]).includes(role),
    ) &&
    (value.restaurantId === undefined ||
      (typeof value.restaurantId === 'number' &&
        Number.isInteger(value.restaurantId))) &&
    typeof value.iat === 'number' &&
    typeof value.exp === 'number'
  );
}
