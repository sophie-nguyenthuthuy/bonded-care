import { Body, Controller, Param, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { PaymentsService } from './payments.service';
import { CreatePaymentIntentDto, RefundDto } from './dto';

@ApiTags('payments')
@Controller({ path: 'payments', version: '1' })
export class PaymentsController {
  constructor(private readonly svc: PaymentsService) {}

  @ApiBearerAuth()
  @Post('intent')
  intent(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePaymentIntentDto,
    @Req() req: Request,
  ) {
    const ip = req.ip ?? '127.0.0.1';
    return this.svc.createIntent(user.orgId, dto, ip);
  }

  @Public()
  @Post('webhook')
  webhook(@Query() params: Record<string, string>) {
    return this.svc.handleWebhook(params);
  }

  @ApiBearerAuth()
  @Post(':id/refund')
  refund(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RefundDto) {
    return this.svc.refund(user.orgId, id, dto);
  }
}
