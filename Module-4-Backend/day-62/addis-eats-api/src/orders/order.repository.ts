import { Order } from "./order.types.js";

export interface OrderRepository {
  byId(id: number): Order | undefined;
  all(): Order[];
  findAll(area?: string): Order[];
  findById(id: number): Order | undefined;
  save(order: Omit<Order, "id">): Order;
  update(id: number, changes: Partial<Pick<Order, "status">>): Order;
}

export const SEEDED_ORDERS: Order[] = [
  {
    id: 1,
    ownerId: "customer-1",
    restaurantId: 1,
    name: "Customer One",
    area: "Bole",
    status: "PENDING",
    dishes: [],
    total: 1200,
  },
  {
    id: 2,
    ownerId: "customer-1",
    restaurantId: 1,
    name: "Customer One",
    area: "Kazanchis",
    status: "CONFIRMED",
    dishes: [],
    total: 2400,
  },
  {
    id: 3,
    ownerId: "customer-2",
    restaurantId: 2,
    name: "Customer Two",
    area: "Piassa",
    status: "PENDING",
    dishes: [],
    total: 1800,
  },
];

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders: Map<number, Order>;

  constructor(initialOrders: Order[] = SEEDED_ORDERS) {
    this.orders = new Map(
      initialOrders.map((order) => [order.id, order])
    );
  }

  byId(id: number): Order | undefined {
    return this.orders.get(id);
  }

  all(): Order[] {
    return Array.from(this.orders.values());
  }

  findAll(area?: string): Order[] {
    const orders = this.all();
    return area ? orders.filter((order) => order.area === area) : orders;
  }

  findById(id: number): Order | undefined {
    return this.byId(id);
  }

  save(order: Omit<Order, "id">): Order {
    const id = Math.max(0, ...this.orders.keys()) + 1;
    const saved: Order = { id, ...order };
    this.orders.set(id, saved);
    return saved;
  }

  update(id: number, changes: Partial<Pick<Order, "status">>): Order {
    const order = this.orders.get(id);
    if (!order) {
      throw new Error(`Order with ID ${id} was not found`);
    }
    const updated = { ...order, ...changes };
    this.orders.set(id, updated);
    return updated;
  }
}