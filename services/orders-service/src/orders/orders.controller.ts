import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CorrelationIdInterceptor } from '../common/interceptors/correlation-id.interceptor';
import { OrdersService } from './orders.service';
import { OrderStatus } from './schemas/order.schema';

interface AuthenticatedRequest extends Request {
  correlationId: string;
}

@Controller('orders')
@UseGuards(JwtAuthGuard)
@UseInterceptors(CorrelationIdInterceptor)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('internal/create')
  async createInternalOrder(
    @Body('userId') userId: string,
    @Body('merchantId') merchantId: string,
    @Body('amount') amount: number,
    @Body('itemsCount') itemsCount: number,
    @Req() req: AuthenticatedRequest,
    @Body('voucherId') voucherId?: string,
  ) {
    return this.ordersService.createOrder(userId, merchantId, amount, itemsCount, req.correlationId, voucherId);
  }

  @Get('merchant')
  async getMerchantOrders(
    @CurrentUser() user: any,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('status') status?: string,
  ) {
    const merchantId = user?.id || user?._id;
    return this.ordersService.getMerchantOrders(merchantId, Number(page), Number(limit), status);
  }

  @Get('merchant/stats')
  async getMerchantOrderStats(@CurrentUser() user: any) {
    const merchantId = user?.id || user?._id;
    return this.ordersService.getMerchantOrderStats(merchantId);
  }

  @Patch(':orderId/status')
  async updateOrderStatus(
    @CurrentUser() user: any,
    @Param('orderId') orderId: string,
    @Body('status') status: OrderStatus,
  ) {
    const merchantId = user?.id || user?._id;
    return this.ordersService.updateOrderStatus(merchantId, orderId, status);
  }
}
