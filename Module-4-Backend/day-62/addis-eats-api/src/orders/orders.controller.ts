import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import type { User } from '../auth/user.js';
import { ApiCommonFailureResponses } from '../common/api-docs.decorators.js';
import { Roles } from '../common/roles.decorator.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { CheckPolicy } from './check-policy.decorator.js';
import { OrderPolicyGuard } from './order-policy.guard.js';
import type { Order } from './order.types.js';
import { OrdersService } from './order.service.js';

type RequestWithUser = Request & { user: User };
type RequestWithOrder = RequestWithUser & { order: Order };

const ALL_ORDER_ROLES = [
  'admin',
  'staff',
  'restaurant-owner',
  'customer',
] as const;

@Controller('orders')
@ApiTags('orders')
@ApiSecurity('api-key')
@ApiBearerAuth('bearer')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @Roles(...ALL_ORDER_ROLES)
  @ApiOperation({ summary: 'List orders visible to the caller' })
  @ApiQuery({ name: 'area', required: false, description: 'Filter by area' })
  @ApiResponse({ status: 200, description: 'Orders visible to the caller.' })
  @ApiCommonFailureResponses()
  findAll(@Req() request: RequestWithUser, @Query('area') area?: string) {
    return this.ordersService.findAll(request.user, area);
  }

  @Get('delayed')
  @Roles(...ALL_ORDER_ROLES)
  @ApiOperation({ summary: 'Demonstrate the five-second timeout' })
  @ApiResponse({ status: 200, description: 'The delayed response completed.' })
  @ApiCommonFailureResponses()
  delayedResponse() {
    return this.ordersService.delayedResponse();
  }

  @Get(':id')
  @Roles(...ALL_ORDER_ROLES)
  @UseGuards(OrderPolicyGuard)
  @CheckPolicy('read')
  @ApiOperation({ summary: 'Get an order visible to the caller' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({ status: 200, description: 'The requested order.' })
  @ApiResponse({ status: 404, description: 'Order does not exist.' })
  @ApiCommonFailureResponses()
  findOne(@Req() request: RequestWithOrder) {
    return request.order;
  }

  @Post()
  @Roles('customer')
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a delivery order' })
  @ApiBody({ type: CreateOrderDto })
  @ApiResponse({ status: 201, description: 'The order was created.' })
  @ApiResponse({ status: 400, description: 'Order input failed validation.' })
  @ApiCommonFailureResponses()
  create(@Body() dto: CreateOrderDto, @Req() request: RequestWithUser) {
    return this.ordersService.create(dto, request.user);
  }

  @Patch(':id/cancel')
  @Roles('customer', 'restaurant-owner', 'staff', 'admin')
  @UseGuards(OrderPolicyGuard)
  @CheckPolicy('cancel')
  @ApiOperation({ summary: 'Cancel an order when permitted by policy' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({ status: 200, description: 'The order was cancelled.' })
  @ApiCommonFailureResponses()
  cancel(@Req() request: RequestWithOrder) {
    return this.ordersService.cancel(request.order);
  }

  @Patch(':id/status')
  @Roles('restaurant-owner', 'staff', 'admin')
  @UseGuards(OrderPolicyGuard)
  @CheckPolicy('updateStatus')
  @ApiOperation({ summary: 'Update an order status when permitted by policy' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiBody({ type: UpdateStatusDto })
  @ApiResponse({ status: 200, description: 'The order status was updated.' })
  @ApiCommonFailureResponses()
  updateStatus(
    @Req() request: RequestWithOrder,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.ordersService.updateStatus(request.order, dto.status);
  }
}
