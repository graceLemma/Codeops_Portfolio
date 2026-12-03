import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { MetricsMiddleware } from '../src/common/metrics.middleware.js';
import { RequestIdMiddleware } from '../src/common/request-id.middleware.js';
import { setupSwagger } from '../src/swagger.js';

describe('Day 62 API (e2e)', () => {
  let app: INestApplication<App>;
  const previousApiKey = process.env.API_KEY;
  const previousJwtSecret = process.env.JWT_SECRET;
  const previousLogLevel = process.env.LOG_LEVEL;
  const previousNodeEnv = process.env.NODE_ENV;
  let openApiDocument: ReturnType<typeof setupSwagger>;
  let customerToken: string;
  let customerTwoToken: string;
  let staffToken: string;

  beforeAll(async () => {
    process.env.API_KEY = 'test-api-key';
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.LOG_LEVEL = 'verbose';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const authService = moduleRef.get(AuthService);
    customerToken = authService
      .login('customer1@addiseats.test', 'customer1-password')
      .accessToken;
    customerTwoToken = authService
      .login('customer2@addiseats.test', 'customer2-password')
      .accessToken;
    staffToken = authService
      .login('staff@addiseats.test', 'staff-password')
      .accessToken;

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    const requestIdMiddleware = app.get(RequestIdMiddleware);
    const metricsMiddleware = app.get(MetricsMiddleware);
    app.use(requestIdMiddleware.use.bind(requestIdMiddleware));
    app.use(metricsMiddleware.use.bind(metricsMiddleware));
    openApiDocument = setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (previousApiKey === undefined) {
      delete process.env.API_KEY;
    } else {
      process.env.API_KEY = previousApiKey;
    }
    if (previousJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousJwtSecret;
    }
    if (previousLogLevel === undefined) {
      delete process.env.LOG_LEVEL;
    } else {
      process.env.LOG_LEVEL = previousLogLevel;
    }
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  });

  it('documents all twelve route handlers and serves Swagger at /docs', async () => {
    const orders = openApiDocument.paths['/api/orders'];
    const restaurants = openApiDocument.paths['/api/restaurants'];
    const summaries = [
      openApiDocument.paths['/api/auth/login']?.post?.summary,
      openApiDocument.paths['/api']?.get?.summary,
      openApiDocument.paths['/api/metrics']?.get?.summary,
      orders?.get?.summary,
      orders?.post?.summary,
      openApiDocument.paths['/api/orders/delayed']?.get?.summary,
      openApiDocument.paths['/api/orders/{id}']?.get?.summary,
      openApiDocument.paths['/api/orders/{id}/cancel']?.patch?.summary,
      openApiDocument.paths['/api/orders/{id}/status']?.patch?.summary,
      restaurants?.get?.summary,
      restaurants?.post?.summary,
      openApiDocument.paths['/api/restaurants/{id}']?.get?.summary,
    ];

    expect(summaries).toHaveLength(12);
    expect(summaries.every(Boolean)).toBe(true);
    expect(openApiDocument.components?.securitySchemes?.['api-key']).toBeTruthy();
    expect(openApiDocument.components?.securitySchemes?.bearer).toBeTruthy();
    expect(orders?.get?.responses['401']).toBeTruthy();
    expect(orders?.get?.responses['403']).toBeTruthy();
    expect(orders?.get?.responses['408']).toBeTruthy();
    expect(orders?.post?.responses['400']).toBeTruthy();
    expect(restaurants?.get?.responses['400']).toBeTruthy();
    expect(restaurants?.post?.responses['403']).toBeTruthy();
    expect(openApiDocument.paths['/api/restaurants/{id}']?.get?.responses['404']).toBeTruthy();
    await request(app.getHttpServer()).get('/docs/').expect(200);
  });

  it('requires an API key and distinguishes missing from invalid keys', async () => {
    await request(app.getHttpServer()).get('/api').expect(401);
    await request(app.getHttpServer())
      .get('/api')
      .set('x-api-key', 'wrong-key')
      .expect(403);
    await request(app.getHttpServer())
      .get('/api')
      .set('x-api-key', 'test-api-key')
      .expect(401);
  });

  it('uses the global roles guard for admin-only operations', async () => {
    await request(app.getHttpServer())
      .post('/api/restaurants')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .send({ name: 'New Restaurant', area: 'Bole' })
      .expect(403);
  });

  it('honours and generates request IDs for API responses', async () => {
    const suppliedId = await request(app.getHttpServer())
      .get('/api')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .set('x-request-id', 'day-59-request')
      .expect(200);
    expect(suppliedId.headers['x-request-id']).toBe('day-59-request');
    expect(suppliedId.text).toBe('Hello World!');

    const generatedId = await request(app.getHttpServer())
      .get('/api')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(generatedId.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f-]{27}$/i,
    );
  });

  it('parses area case-insensitively and rejects unsupported areas', async () => {
    for (const area of ['bole', 'BOLE']) {
      const response = await request(app.getHttpServer())
        .get(`/api/restaurants?area=${area}`)
        .set('x-api-key', 'test-api-key')
        .set('authorization', `Bearer ${customerToken}`)
        .expect(200);
      expect(response.body).toEqual([
        { id: 1, name: 'Yod Abyssinia', area: 'Bole', isOpen: true },
      ]);
    }

    await request(app.getHttpServer())
      .get('/api/restaurants?area=adama')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .expect(400);
  });

  it('counts endpoint requests and exposes the Map at /api/metrics', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/metrics')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${staffToken}`)
      .expect(200);
    expect(response.body['GET /api']).toBeGreaterThan(0);
    expect(response.body['GET /api/restaurants']).toBe(3);
    expect(response.body['GET /api/metrics']).toBe(1);
  });

  it('issues a role-bearing access token for a seeded customer', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('x-api-key', 'test-api-key')
      .send({
        email: 'customer1@addiseats.test',
        password: 'customer1-password',
      })
      .expect(201);
    const claims = JSON.parse(
      Buffer.from(login.body.accessToken.split('.')[1], 'base64url').toString('utf8'),
    );

    expect(login.body.user.roles).toEqual(['customer']);
    expect(claims.roles).toEqual(['customer']);
  });

  it('filters the orders collection to the authenticated customer', async () => {
    const firstCustomer = await request(app.getHttpServer())
      .get('/api/orders')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .expect(200);
    const secondCustomer = await request(app.getHttpServer())
      .get('/api/orders')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerTwoToken}`)
      .expect(200);

    expect(firstCustomer.body).toHaveLength(2);
    expect(
      firstCustomer.body.every(
        (order: { ownerId: string }) => order.ownerId === 'customer-1',
      ),
    ).toBe(true);
    expect(secondCustomer.body).toHaveLength(1);
    expect(secondCustomer.body[0].ownerId).toBe('customer-2');
  });

  it('allows a customer to read an order they created', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/orders')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .send({ customer: 'Demo User', area: 'Bole', totalSantim: 1200 })
      .expect(201);
    expect(created.body.ownerId).toBe('customer-1');

    const found = await request(app.getHttpServer())
      .get(`/api/orders/${created.body.id}`)
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(found.body.id).toBe(created.body.id);
  });

  it('redacts authorization, x-api-key, and phone in logs and carries request IDs into service logs', async () => {
    const output = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    let loggedLines: string[] = [];
    try {
      await request(app.getHttpServer())
        .post('/api/orders')
        .set('x-api-key', 'test-api-key')
        .set('authorization', `Bearer ${customerToken}`)
        .set('x-request-id', 'redaction-request-id')
        .send({
          customer: 'Redaction Test',
          area: 'Bole',
          totalSantim: 990,
          phone: '0912345678',
        })
        .expect(201);
    } finally {
      loggedLines = output.mock.calls.map(([line]) => String(line));
      output.mockRestore();
    }

    const logged = loggedLines.join('\n');
    expect(logged).toContain('[REDACTED]');
    expect(logged).toContain('order.created');
    expect(logged).toContain('redaction-request-id');
    expect(logged).not.toContain(customerToken);
    expect(logged).not.toContain('test-api-key');
    expect(logged).not.toContain('0912345678');
  });

  it('answers 408 when the deliberate service delay exceeds five seconds', async () => {
    await request(app.getHttpServer())
      .get('/api/orders/delayed')
      .set('x-api-key', 'test-api-key')
      .set('authorization', `Bearer ${customerToken}`)
      .timeout({ response: 6000, deadline: 7000 })
      .expect(408);
  }, 7000);
});
