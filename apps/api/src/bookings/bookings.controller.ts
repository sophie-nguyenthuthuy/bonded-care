import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { BookingsService } from './bookings.service';
import { AssignHelperDto, BookingQueryDto, CancelBookingDto, CreateBookingDto } from './dto';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller({ path: 'bookings', version: '1' })
export class BookingsController {
  constructor(private readonly svc: BookingsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() q: BookingQueryDto) {
    return this.svc.list(user.orgId, q);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.get(user.orgId, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto) {
    return this.svc.create(user.orgId, dto);
  }

  @Post(':id/request')
  request(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.request(user.orgId, id);
  }

  @Post(':id/start-matching')
  startMatching(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.startMatching(user.orgId, id);
  }

  @Post(':id/assign-helper')
  assignHelper(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: AssignHelperDto,
  ) {
    return this.svc.assignHelper(user.orgId, id, dto);
  }

  @Post(':id/start')
  start(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.start(user.orgId, id);
  }

  @Post(':id/complete')
  complete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.complete(user.orgId, id);
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: CancelBookingDto) {
    return this.svc.cancel(user.orgId, id, dto);
  }

  @Post(':id/dispute')
  dispute(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.dispute(user.orgId, id);
  }

  @Post(':id/accept')
  accept(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.accept(user.orgId, id);
  }

  @Post(':id/decline')
  decline(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.svc.decline(user.orgId, id);
  }
}
