import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TrainingService } from './training.service';
import { CompleteEnrollmentDto, CreateCourseDto, EnrollDto, UpdateCourseDto } from './dto';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('training')
@ApiBearerAuth()
@Controller({ path: 'training', version: '1' })
export class TrainingController {
  constructor(private readonly svc: TrainingService) {}

  @Get('courses')
  listCourses(@CurrentUser() user: AuthUser) {
    return this.svc.listCourses(user.orgId);
  }

  @Post('courses')
  @Roles('ADMIN', 'OPS')
  createCourse(@CurrentUser() user: AuthUser, @Body() dto: CreateCourseDto) {
    return this.svc.createCourse(user.orgId, dto);
  }

  @Patch('courses/:id')
  @Roles('ADMIN', 'OPS')
  updateCourse(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateCourseDto) {
    return this.svc.updateCourse(user.orgId, id, dto);
  }

  @Post('courses/:id/enroll')
  enroll(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: EnrollDto) {
    return this.svc.enroll(user.orgId, id, dto);
  }

  @Post('enrollments/:enrollmentId/complete')
  @Roles('ADMIN', 'OPS')
  complete(
    @CurrentUser() user: AuthUser,
    @Param('enrollmentId') enrollmentId: string,
    @Body() dto: CompleteEnrollmentDto,
  ) {
    return this.svc.complete(user.orgId, enrollmentId, dto, user.userId);
  }
}
