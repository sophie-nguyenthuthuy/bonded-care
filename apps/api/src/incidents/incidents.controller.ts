import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { IncidentsService } from './incidents.service';
import { ReportIncidentDto, UpdateIncidentStatusDto } from './dto';

@ApiTags('incidents')
@ApiBearerAuth()
@Controller({ path: 'incidents', version: '1' })
export class IncidentsController {
  constructor(private readonly svc: IncidentsService) {}

  @Get()
  @Roles('ADMIN', 'OPS')
  list(@CurrentUser() user: AuthUser) {
    return this.svc.list(user.orgId);
  }

  @Post()
  report(@CurrentUser() user: AuthUser, @Body() dto: ReportIncidentDto) {
    return this.svc.report(user.orgId, user.userId, dto);
  }

  @Patch(':id/status')
  @Roles('ADMIN', 'OPS')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateIncidentStatusDto,
  ) {
    return this.svc.updateStatus(user.orgId, id, dto);
  }

  @Post(':id/escalate')
  @Roles('ADMIN', 'OPS')
  escalate(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.escalate(user.orgId, id);
  }

  @Post(':id/investigate')
  @Roles('ADMIN', 'OPS')
  investigate(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.updateStatus(user.orgId, id, { status: 'INVESTIGATING' });
  }

  @Post(':id/resolve')
  @Roles('ADMIN', 'OPS')
  resolve(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.updateStatus(user.orgId, id, { status: 'RESOLVED' });
  }
}
