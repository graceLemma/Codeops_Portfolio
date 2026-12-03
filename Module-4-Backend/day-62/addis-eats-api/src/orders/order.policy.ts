import { Injectable } from '@nestjs/common';
import type { User } from '../auth/user.js';
import type { Order } from './order.types.js';

@Injectable()
export class OrderPolicy {
  read(user: User, order: Order): boolean {
    if (user.roles.includes('staff')) {
      return true;
    }

    return user.roles.some((role) => {
      switch (role) {
        case 'admin':
          return true;
        case 'customer':
          return order.ownerId === user.id;
        case 'restaurant-owner':
          return order.restaurantId === user.restaurantId;
        case 'staff':
          return true;
        default:
          return this.unreachableRole(role);
      }
    });
  }

  cancel(user: User, order: Order): boolean {
    if (user.roles.includes('staff')) {
      return true;
    }

    return user.roles.some((role) => {
      switch (role) {
        case 'admin':
          return true;
        case 'customer':
          return order.ownerId === user.id && order.status === 'PENDING';
        case 'restaurant-owner':
          return (
            order.restaurantId === user.restaurantId &&
            order.status === 'PENDING'
          );
        case 'staff':
          return true;
        default:
          return this.unreachableRole(role);
      }
    });
  }

  updateStatus(user: User, order: Order): boolean {
    if (user.roles.includes('staff')) {
      return true;
    }

    return user.roles.some((role) => {
      switch (role) {
        case 'admin':
          return true;
        case 'customer':
          return false;
        case 'restaurant-owner':
          return order.restaurantId === user.restaurantId;
        case 'staff':
          return true;
        default:
          return this.unreachableRole(role);
      }
    });
  }

  private unreachableRole(_role: never): never {
    throw new Error('Unsupported user role');
  }
}
