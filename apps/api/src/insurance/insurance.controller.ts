import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InsuranceService } from './insurance.service';
import { FileClaimDto, IssuePolicyDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('insurance')
@ApiBearerAuth()
@Controller({ path: 'insurance', version: '1' })
export class InsuranceController {
  constructor(private readonly svc: InsuranceService) {}

  @Get('policies')
  listPolicies(@CurrentUser() user: AuthUser) {
    return this.svc.listPolicies(user.orgId);
  }

  @Post('policies')
  @Roles('ADMIN', 'OPS')
  issuePolicy(@CurrentUser() user: AuthUser, @Body() dto: IssuePolicyDto) {
    return this.svc.issuePolicy(user.orgId, dto);
  }

  @Post('claims')
  fileClaim(@CurrentUser() user: AuthUser, @Body() dto: FileClaimDto) {
    return this.svc.fileClaim(user.orgId, dto);
  }
}
