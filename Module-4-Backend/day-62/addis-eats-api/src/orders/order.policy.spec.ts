import type { User, UserRole } from '../auth/user.js';
import type { Order } from './order.types.js';
import { OrderPolicy } from './order.policy.js';

const policy = new OrderPolicy();

function user(
  id: string,
  role: UserRole,
  restaurantId?: number,
): User {
  return {
    id,
    email: `${id}@addiseats.test`,
    roles: [role],
    ...(restaurantId === undefined ? {} : { restaurantId }),
  };
}

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 1,
    ownerId: 'customer-1',
    restaurantId: 1,
    name: 'Customer One',
    area: 'Bole',
    status: 'PENDING',
    dishes: [],
    total: 1200,
    ...overrides,
  };
}

describe('OrderPolicy', () => {
  it('allows staff to read, cancel, and update any order', () => {
    const staff = user('staff-1', 'staff');
    const deliveredOrder = order({ status: 'DELIVERED', restaurantId: 4 });

    expect(policy.read(staff, deliveredOrder)).toBe(true);
    expect(policy.cancel(staff, deliveredOrder)).toBe(true);
    expect(policy.updateStatus(staff, deliveredOrder)).toBe(true);
  });

  it('allows customers to read and cancel their own pending orders', () => {
    const customer = user('customer-1', 'customer');
    const pendingOrder = order();

    expect(policy.read(customer, pendingOrder)).toBe(true);
    expect(policy.cancel(customer, pendingOrder)).toBe(true);
  });

  it("refuses customers access to another customer's order", () => {
    expect(
      policy.read(user('customer-1', 'customer'), order({ ownerId: 'customer-2' })),
    ).toBe(false);
  });

  it('refuses customers cancelling another customer’s order', () => {
    expect(
      policy.cancel(
        user('customer-1', 'customer'),
        order({ ownerId: 'customer-2' }),
      ),
    ).toBe(false);
  });

  it('refuses customers changing an order status', () => {
    expect(policy.updateStatus(user('customer-1', 'customer'), order())).toBe(
      false,
    );
  });

  it('refuses restaurant owners updating orders outside their restaurant', () => {
    const owner = user('restaurant-owner-1', 'restaurant-owner', 1);

    expect(policy.updateStatus(owner, order({ restaurantId: 2 }))).toBe(false);
    expect(policy.updateStatus(owner, order({ restaurantId: 1 }))).toBe(true);
  });
});
