import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BhxhService } from './bhxh.service';
import { ListContributionsQueryDto, MarkContributionPaidDto, RegisterBhxhDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('bhxh')
@ApiBearerAuth()
@Controller({ path: 'bhxh', version: '1' })
export class BhxhController {
  constructor(private readonly svc: BhxhService) {}

  @Post('register')
  @Roles('ADMIN', 'OPS')
  register(@CurrentUser() user: AuthUser, @Body() dto: RegisterBhxhDto) {
    return this.svc.register(user.orgId, dto);
  }

  @Get('contributions')
  list(@CurrentUser() user: AuthUser, @Query() q: ListContributionsQueryDto) {
    return this.svc.listContributions(user.orgId, q);
  }

  @Post('contributions/generate/:year/:month')
  @Roles('ADMIN', 'OPS')
  generate(
    @CurrentUser() user: AuthUser,
    @Param('year') year: string,
    @Param('month') month: string,
  ) {
    return this.svc.generateMonthlyBatch(user.orgId, Number(year), Number(month));
  }

  @Patch('contributions/:id/paid')
  @Roles('ADMIN', 'OPS')
  paid(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: MarkContributionPaidDto,
  ) {
    return this.svc.markPaid(user.orgId, id, dto);
  }
}
