import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto, HideReviewDto } from './dto';

@ApiTags('reviews')
@ApiBearerAuth()
@Controller({ path: 'reviews', version: '1' })
export class ReviewsController {
  constructor(private readonly svc: ReviewsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('helperUserId') helperUserId?: string) {
    return this.svc.list(user.orgId, helperUserId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateReviewDto) {
    return this.svc.create(user.orgId, user.userId, dto);
  }

  @Post(':id/hide')
  @Roles('ADMIN', 'OPS')
  hide(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: HideReviewDto) {
    return this.svc.hide(user.orgId, id, dto);
  }
}
