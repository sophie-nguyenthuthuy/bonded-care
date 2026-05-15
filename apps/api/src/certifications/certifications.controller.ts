import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CertificationsService } from './certifications.service';
import { IssueCertificationDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('certifications')
@ApiBearerAuth()
@Controller({ path: 'certifications', version: '1' })
export class CertificationsController {
  constructor(private readonly svc: CertificationsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('helperProfileId') helperProfileId?: string) {
    return this.svc.list(user.orgId, helperProfileId);
  }

  @Post()
  @Roles('ADMIN', 'OPS')
  issue(@CurrentUser() user: AuthUser, @Body() dto: IssueCertificationDto) {
    return this.svc.issue(user.orgId, dto, user.userId);
  }

  @Post(':id/revoke')
  @Roles('ADMIN', 'OPS')
  revoke(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.revoke(user.orgId, id);
  }
}
