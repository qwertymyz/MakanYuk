import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OrderStatus } from '@prisma/client';

import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { Roles } from '../auth/decorators/roles.decorators';
import { RolesGuard } from '../auth/guard/roles.guard';

interface AuthRequest {
  user: {
    id: number;
    email: string;
    role: string;
  };
}

@Controller('orders')
@UseGuards(AuthGuard('jwt'))
export class OrderController {
  constructor(private orderService: OrderService) {}

  // CREATE ORDER - AUTHENTICATED USER (CUSTOMER / ADMIN)
  @Post()
  create(@Req() req: AuthRequest, @Body() data: CreateOrderDto) {
    return this.orderService.create(req.user.id, data);
  }

  // GET ALL ORDERS - ADMIN ONLY
  // ?status=PENDING
  @Get()
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  findAll(
    @Query('status', new ParseEnumPipe(OrderStatus, { optional: true }))
    status?: OrderStatus,
  ) {
    return this.orderService.findAll(status);
  }

  // GET MY ORDERS - AUTHENTICATED USER
  @Get('my')
  findMyOrders(@Req() req: AuthRequest) {
    return this.orderService.findMyOrders(req.user.id);
  }

  // GET ORDER BY ID - OWNER OR ADMIN
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthRequest,
  ) {
    return this.orderService.findOne(id, req.user);
  }

  // UPDATE ORDER STATUS - ADMIN ONLY
  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(id, data.status);
  }

  // CANCEL MY ORDER - OWNER ONLY (hanya PENDING)
  @Patch(':id/cancel')
  cancelMyOrder(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthRequest,
  ) {
    return this.orderService.cancelMyOrder(id, req.user.id);
  }
}
