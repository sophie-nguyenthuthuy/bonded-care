import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CamerasService } from './cameras.service';
import { RegisterCameraDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('cameras')
@ApiBearerAuth()
@Controller({ path: 'cameras', version: '1' })
export class CamerasController {
  constructor(private readonly svc: CamerasService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('customerProfileId') customerProfileId?: string) {
    return this.svc.list(user.orgId, customerProfileId);
  }

  @Post()
  register(@CurrentUser() user: AuthUser, @Body() dto: RegisterCameraDto) {
    return this.svc.register(user.orgId, dto);
  }

  @Get(':id/stream-url')
  @Roles('ADMIN', 'OPS')
  reveal(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.revealStreamUrl(user.orgId, id).then((streamUrl) => ({ id, streamUrl }));
  }

  @Post(':id/revoke')
  revoke(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.revoke(user.orgId, id);
  }
}
