import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { User } from '../auth/user.js';
import { ORDER_POLICY_KEY } from './check-policy.decorator.js';
import type { OrderRepository } from './order.repository.js';
import { OrderPolicy } from './order.policy.js';
import { OrderPolicyGuard } from './order-policy.guard.js';
import type { Order } from './order.types.js';

describe('OrderPolicyGuard', () => {
  it('loads the order once and stashes it on the request', () => {
    const order: Order = {
      id: 7,
      ownerId: 'customer-1',
      restaurantId: 1,
      name: 'Customer One',
      area: 'Bole',
      status: 'PENDING',
      dishes: [],
      total: 1200,
    };
    const findById = vi.fn(() => order);
    const repository: OrderRepository = {
      byId: () => undefined,
      all: () => [],
      findAll: () => [],
      findById,
      save: (value) => ({ id: 7, ...value }),
      update: () => order,
    };
    const request: {
      params: { id: string };
      user: User;
      order?: Order;
    } = {
      params: { id: '7' },
      user: {
        id: 'customer-1',
        email: 'customer1@addiseats.test',
        roles: ['customer'],
      } satisfies User,
    };
    const handler = () => undefined;
    class TestController {}
    Reflect.defineMetadata(ORDER_POLICY_KEY, 'read', handler);
    const context = {
      getHandler: () => handler,
      getClass: () => TestController,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    const reflector = new Reflector();
    const guard = new OrderPolicyGuard(
      reflector,
      new OrderPolicy(),
      repository,
    );

    expect(guard.canActivate(context)).toBe(true);
    expect(findById).toHaveBeenCalledTimes(1);
    expect(request.order).toBe(order);
  });
});
