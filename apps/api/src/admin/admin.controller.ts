import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('admin')
@ApiBearerAuth()
@Roles('ADMIN', 'OPS')
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(private readonly svc: AdminService) {}

  @Get('stats')
  stats(@CurrentUser() user: AuthUser) {
    return this.svc.stats(user.orgId);
  }

  @Get('bhxh-compliance')
  bhxh(@CurrentUser() user: AuthUser) {
    return this.svc.bhxhCompliance(user.orgId);
  }
}
