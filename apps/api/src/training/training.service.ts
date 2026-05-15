import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CertificationsService } from '../certifications/certifications.service';
import type { CompleteEnrollmentDto, CreateCourseDto, EnrollDto, UpdateCourseDto } from './dto';

const PASSING_SCORE = 70;

@Injectable()
export class TrainingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly certs: CertificationsService,
  ) {}

  listCourses(orgId: string) {
    return this.prisma.trainingCourse.findMany({
      where: { orgId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  createCourse(orgId: string, dto: CreateCourseDto) {
    return this.prisma.trainingCourse.create({ data: { ...dto, orgId } });
  }

  async updateCourse(orgId: string, id: string, dto: UpdateCourseDto) {
    const found = await this.prisma.trainingCourse.findFirst({ where: { id, orgId } });
    if (!found) throw new NotFoundException('Course not found');
    return this.prisma.trainingCourse.update({ where: { id }, data: dto });
  }

  async enroll(orgId: string, courseId: string, dto: EnrollDto) {
    const course = await this.prisma.trainingCourse.findFirst({ where: { id: courseId, orgId } });
    if (!course) throw new NotFoundException('Course not found');
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id: dto.helperProfileId, user: { orgId } },
    });
    if (!helper) throw new NotFoundException('Helper not found');
    return this.prisma.trainingEnrollment.create({
      data: { courseId, helperProfileId: dto.helperProfileId },
    });
  }

  async complete(orgId: string, enrollmentId: string, dto: CompleteEnrollmentDto, actorId: string) {
    const enrollment = await this.prisma.trainingEnrollment.findFirst({
      where: { id: enrollmentId, course: { orgId } },
      include: { course: true },
    });
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    if (enrollment.completedAt) throw new BadRequestException('Enrollment already completed');

    const passed = dto.score >= PASSING_SCORE;
    const updated = await this.prisma.trainingEnrollment.update({
      where: { id: enrollmentId },
      data: { score: dto.score, passed, completedAt: new Date() },
    });

    if (passed) {
      const cert = await this.certs.issue(
        orgId,
        {
          helperProfileId: enrollment.helperProfileId,
          type: enrollment.course.certificationType,
          issuer: 'Bonded Care Academy',
          certificateNo: `BC-${enrollment.course.slug}-${enrollment.id.slice(-6).toUpperCase()}`,
          issuedAt: new Date().toISOString(),
        },
        actorId,
      );
      await this.prisma.trainingEnrollment.update({
        where: { id: enrollmentId },
        data: { certificateIssuedId: cert.id },
      });
    }
    return updated;
  }
}
