import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { computeMonthlyContribution } from './bhxh.constants';
import type {
  ListContributionsQueryDto,
  MarkContributionPaidDto,
  RegisterBhxhDto,
} from './dto';

@Injectable()
export class BhxhService {
  constructor(private readonly prisma: PrismaService) {}

  async register(orgId: string, dto: RegisterBhxhDto) {
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id: dto.helperProfileId, user: { orgId } },
    });
    if (!helper) throw new NotFoundException('Helper not found');
    return this.prisma.bhxhRegistration.upsert({
      where: { helperProfileId: dto.helperProfileId },
      create: {
        helperProfileId: dto.helperProfileId,
        bhxhNumber: dto.bhxhNumber,
        monthlySalaryVnd: dto.monthlySalaryVnd,
        employerEntity: dto.employerEntity ?? 'PLATFORM',
        status: 'SUBMITTED',
      },
      update: {
        bhxhNumber: dto.bhxhNumber,
        monthlySalaryVnd: dto.monthlySalaryVnd,
        employerEntity: dto.employerEntity ?? 'PLATFORM',
      },
    });
  }

  async listContributions(orgId: string, q: ListContributionsQueryDto) {
    const rows = await this.prisma.bhxhContribution.findMany({
      where: {
        registration: {
          helper: { user: { orgId } },
          ...(q.registrationId ? { id: q.registrationId } : {}),
        },
        ...(q.periodYear ? { periodYear: q.periodYear } : {}),
        ...(q.periodMonth ? { periodMonth: q.periodMonth } : {}),
      },
      orderBy: [{ periodYear: 'desc' }, { periodMonth: 'desc' }],
      take: 500,
      include: {
        registration: {
          select: { bhxhNumber: true, helper: { select: { user: { select: { fullName: true } } } } },
        },
      },
    });
    // Flat shape for the BHXH admin table (status derived from paidAt).
    return rows.map((r) => ({
      id: r.id,
      helperName: r.registration?.helper?.user?.fullName ?? '—',
      bhxhNumber: r.registration?.bhxhNumber ?? '—',
      periodYear: r.periodYear,
      periodMonth: r.periodMonth,
      salaryVnd: r.salaryVnd,
      employeeContribVnd: r.employeeContribVnd,
      employerContribVnd: r.employerContribVnd,
      status: r.paidAt ? 'PAID' : 'PENDING',
      paidAt: r.paidAt ? r.paidAt.toISOString() : null,
    }));
  }

  /**
   * Generates contribution rows for a given year/month for every ACTIVE
   * registration. Idempotent thanks to the (registrationId, periodYear,
   * periodMonth) unique constraint.
   */
  async generateMonthlyBatch(orgId: string, year: number, month: number) {
    const regs = await this.prisma.bhxhRegistration.findMany({
      where: { helper: { user: { orgId } }, status: 'ACTIVE' },
    });
    const created: string[] = [];
    for (const r of regs) {
      const amounts = computeMonthlyContribution(r.monthlySalaryVnd);
      const c = await this.prisma.bhxhContribution.upsert({
        where: {
          registrationId_periodYear_periodMonth: {
            registrationId: r.id,
            periodYear: year,
            periodMonth: month,
          },
        },
        create: {
          registrationId: r.id,
          periodYear: year,
          periodMonth: month,
          salaryVnd: amounts.baseSalaryVnd,
          employeeContribVnd: amounts.employeeVnd,
          employerContribVnd: amounts.employerVnd,
        },
        update: {
          salaryVnd: amounts.baseSalaryVnd,
          employeeContribVnd: amounts.employeeVnd,
          employerContribVnd: amounts.employerVnd,
        },
      });
      created.push(c.id);
    }
    return { generated: created.length, ids: created };
  }

  async markPaid(orgId: string, id: string, dto: MarkContributionPaidDto) {
    const contrib = await this.prisma.bhxhContribution.findFirst({
      where: { id, registration: { helper: { user: { orgId } } } },
    });
    if (!contrib) throw new NotFoundException('Contribution not found');
    return this.prisma.bhxhContribution.update({
      where: { id },
      data: { paidAt: new Date(), receiptUrl: dto.receiptUrl ?? null },
    });
  }
}
