import { Module } from "@nestjs/common";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./order.service.js";
import { InMemoryOrderRepository } from "./order.repository.js";
import { OrderPolicy } from "./order.policy.js";
import { OrderPolicyGuard } from "./order-policy.guard.js";

@Module({
  controllers: [OrdersController],
  providers: [
    OrdersService,
    OrderPolicy,
    OrderPolicyGuard,
    {
      provide: "ORDER_REPOSITORY",
      useClass: InMemoryOrderRepository,
    },
  ],
  exports: [OrdersService],
})
export class OrdersModule {}