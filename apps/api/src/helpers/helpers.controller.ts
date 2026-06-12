import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { HelpersService } from './helpers.service';
import { HelperQueryDto, UpdateHelperDto } from './dto';

@ApiTags('helpers')
@ApiBearerAuth()
@Controller({ path: 'helpers', version: '1' })
export class HelpersController {
  constructor(private readonly svc: HelpersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() q: HelperQueryDto) {
    return this.svc.list(user.orgId, q);
  }

  // Declared before `:id` so "me" is not captured as an id param.
  @Get('me/onboarding')
  @Roles('HELPER', 'ADMIN', 'OPS')
  onboarding(@CurrentUser() user: AuthUser) {
    return this.svc.getOnboardingStatus(user.orgId, user.userId);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.get(user.orgId, id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'OPS', 'HELPER')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateHelperDto) {
    return this.svc.update(user.orgId, id, dto);
  }

  @Post(':id/recompute-trust')
  @Roles('ADMIN', 'OPS')
  recompute(@Param('id') id: string) {
    return this.svc.recomputeTrustScore(id).then((trustScore) => ({ id, trustScore }));
  }
}
