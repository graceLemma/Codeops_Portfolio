import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const previousJwtSecret = process.env.JWT_SECRET;
  const service = new AuthService();

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret';
  });

  afterAll(() => {
    if (previousJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousJwtSecret;
    }
  });

  it('includes seeded user roles and restaurant scope in the signed token', () => {
    const { accessToken, user } = service.login(
      'owner@addiseats.test',
      'owner-password',
    );
    const claims = JSON.parse(
      Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf8'),
    );

    expect(user.roles).toEqual(['restaurant-owner']);
    expect(claims.roles).toEqual(['restaurant-owner']);
    expect(claims.restaurantId).toBe(1);
    expect(service.verifyAccessToken(accessToken)).toEqual(user);
  });

  it('refuses invalid bearer credentials', () => {
    expect(() => service.login('customer1@addiseats.test', 'wrong')).toThrow(
      UnauthorizedException,
    );
  });
});
