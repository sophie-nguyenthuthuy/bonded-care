import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BackgroundCheckService } from './background-check.service';
import { IngestBgCheckResultDto, RequestBgCheckDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('background-check')
@ApiBearerAuth()
@Controller({ path: 'background-check', version: '1' })
export class BackgroundCheckController {
  constructor(private readonly svc: BackgroundCheckService) {}

  @Get()
  @Roles('ADMIN', 'OPS')
  list(@CurrentUser() user: AuthUser) {
    return this.svc.list(user.orgId);
  }

  @Post('request')
  @Roles('ADMIN', 'OPS')
  request(@CurrentUser() user: AuthUser, @Body() dto: RequestBgCheckDto) {
    return this.svc.request(user.orgId, dto);
  }

  @Post('ingest')
  @Roles('ADMIN', 'OPS')
  ingest(@CurrentUser() user: AuthUser, @Body() dto: IngestBgCheckResultDto) {
    return this.svc.ingestResult(user.orgId, dto);
  }
}
