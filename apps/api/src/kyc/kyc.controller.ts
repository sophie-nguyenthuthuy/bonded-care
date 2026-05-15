import { Body, Controller, Get, Headers, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { KycService } from './kyc.service';
import { KycWebhookDto, SubmitKycDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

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
