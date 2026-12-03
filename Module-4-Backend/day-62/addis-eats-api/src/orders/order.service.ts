import { Injectable, Inject } from "@nestjs/common";
import type { Order, Area } from "./order.types.js";
import type { OrderRepository } from "./order.repository.js";
import { OrderNotFoundError } from "./order.error.js";
import type { CreateOrderDto } from "./dto/create-order.dto.js";
import { StructuredLogger } from "../common/structured-logger.js";
import type { User } from "../auth/user.js";
import { OrderPolicy } from "./order.policy.js";
import type { OrderStatus } from "./order.types.js";

@Injectable()
export class OrdersService {
  constructor(
    @Inject("ORDER_REPOSITORY") private readonly repository: OrderRepository,
    private readonly logger: StructuredLogger,
    private readonly orderPolicy: OrderPolicy,
  ) {}

  findAll(user: User, area?: string): Order[] {
    return this.repository
      .findAll(area)
      .filter((order) => this.orderPolicy.read(user, order));
  }

  find(id: number): Order {
    const order = this.repository.findById(id);
    if (!order) {
      throw new OrderNotFoundError(id);
    }
    return order;
  }

  create(dto: CreateOrderDto, user: User): Order {
    const order = this.repository.save({
      name: dto.customer,
      ownerId: user.id,
      restaurantId: dto.restaurantId ?? 1,
      area: dto.area,
      status: "PENDING",
      dishes: [],
      phone: dto.phone,
      total: dto.totalSantim,
    });
    this.logger.log({ event: "order.created", orderId: order.id }, OrdersService.name);
    return order;
  }

  cancel(order: Order): Order {
    return this.repository.update(order.id, { status: "CANCELLED" });
  }

  updateStatus(order: Order, status: OrderStatus): Order {
    return this.repository.update(order.id, { status });
  }

  async delayedResponse(): Promise<{ delayed: true }> {
    await new Promise((resolve) => setTimeout(resolve, 5100));
    return { delayed: true };
  }
}

export class OrderService {
  constructor(
    private readonly repository: OrderRepository
  ) {}

  find(id: number): Order {
    const order = this.repository.byId(id);

    if (!order) {
      throw new OrderNotFoundError(id);
    }

    return order;
  }

  feesByArea(): Record<Area, number> {
    return {
      Bole: 40,
      Kazanchis: 60,
      Piassa: 60,
      CMC: 60,
    };
  }

  summarise<K extends keyof Order>(
    key: K
  ): Order[K][] {
    return this.repository.all().map(
      (order) => order[key]
    );
  }
}