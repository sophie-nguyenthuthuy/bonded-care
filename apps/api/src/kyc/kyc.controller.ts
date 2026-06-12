import { Body, Controller, Get, Headers, Param, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { KycService } from './kyc.service';
import { KycWebhookDto, SubmitKycDto } from './dto';

@ApiTags('kyc')
@Controller({ path: 'kyc', version: '1' })
export class KycController {
  constructor(private readonly svc: KycService) {}

  @ApiBearerAuth()
  @Post('submit')
  submit(@CurrentUser() user: AuthUser, @Body() dto: SubmitKycDto) {
    return this.svc.submit(user.orgId, dto);
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'OPS')
  @Get()
  list(@CurrentUser() user: AuthUser, @Query('status') status?: string) {
    return this.svc.listForReview(user.orgId, status);
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'OPS')
  @Post(':id/approve')
  approve(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.decide(user.orgId, id, 'approve');
  }

  @ApiBearerAuth()
  @Roles('ADMIN', 'OPS')
  @Post(':id/reject')
  reject(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.decide(user.orgId, id, 'reject');
  }

  @ApiBearerAuth()
  @Get(':helperProfileId/status')
  status(@CurrentUser() user: AuthUser, @Param('helperProfileId') helperProfileId: string) {
    return this.svc.status(user.orgId, helperProfileId);
  }

  @Public()
  @ApiHeader({ name: 'x-bondedcare-signature', required: true })
  @Post('webhook')
  webhook(
    @Req() req: Request,
    @Headers('x-bondedcare-signature') signature: string | undefined,
    @Body() payload: KycWebhookDto,
  ) {
    const raw = JSON.stringify(req.body ?? payload);
    return this.svc.handleWebhook(raw, signature, payload);
  }
}
