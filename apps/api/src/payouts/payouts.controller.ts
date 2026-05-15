import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { PayoutsService } from './payouts.service';
import { GeneratePayoutBatchDto, MarkPayoutPaidDto } from './dto';

@ApiTags('payouts')
@ApiBearerAuth()
@Roles('ADMIN', 'OPS')
@Controller({ path: 'payouts', version: '1' })
export class PayoutsController {
  constructor(private readonly svc: PayoutsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.svc.list(user.orgId);
  }

  @Post('generate-batch')
  generate(@CurrentUser() user: AuthUser, @Body() dto: GeneratePayoutBatchDto) {
    return this.svc.generateBatch(user.orgId, dto);
  }

  @Patch(':id/paid')
  paid(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: MarkPayoutPaidDto) {
    return this.svc.markPaid(user.orgId, id, dto);
  }
}
