import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { User } from '../auth/user.js';
import type { OrderRepository } from './order.repository.js';
import { OrderPolicy } from './order.policy.js';
import {
  ORDER_POLICY_KEY,
  type OrderPolicyAction,
} from './check-policy.decorator.js';
import type { Order } from './order.types.js';

type RequestWithOrder = Request & {
  user: User;
  order?: Order;
};

@Injectable()
export class OrderPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly policy: OrderPolicy,
    @Inject('ORDER_REPOSITORY')
    private readonly repository: OrderRepository,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const action = this.reflector.getAllAndOverride<OrderPolicyAction>(
      ORDER_POLICY_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!action) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithOrder>();
    const orderId = Number(request.params.id);
    const order = this.repository.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} was not found`);
    }
    request.order = order;

    if (!this.policy[action](request.user, order)) {
      throw new ForbiddenException('You are not allowed to perform this action');
    }
    return true;
  }
}
