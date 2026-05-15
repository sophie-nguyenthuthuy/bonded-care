import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Tiny "what's on fire" dashboard: counts of items needing ops attention,
   * plus monthly GMV (gross merchandise volume in VND).
   */
  async stats(orgId: string) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [pendingKyc, flaggedHelpers, openIncidents, monthlyGmvAgg] = await Promise.all([
      this.prisma.kycRecord.count({
        where: { status: 'PENDING', helper: { user: { orgId } } },
      }),
      this.prisma.helperProfile.count({
        where: { user: { orgId }, OR: [{ status: 'SUSPENDED' }, { trustScore: { lt: 40 } }] },
      }),
      this.prisma.incidentReport.count({
        where: { orgId, status: { in: ['OPEN', 'INVESTIGATING', 'ESCALATED_POLICE'] } },
      }),
      this.prisma.booking.aggregate({
        where: {
          orgId,
          status: 'COMPLETED',
          completedAt: { gte: monthStart },
        },
        _sum: { totalPriceVnd: true },
      }),
    ]);

    return {
      pendingKyc,
      flaggedHelpers,
      openIncidents,
      monthlyGmvVnd: monthlyGmvAgg._sum.totalPriceVnd ?? 0,
      generatedAt: new Date().toISOString(),
    };
  }

  bhxhCompliance(orgId: string) {
    return this.prisma.helperProfile.findMany({
      where: { user: { orgId }, status: 'ACTIVE' },
      select: {
        id: true,
        user: { select: { fullName: true } },
        bhxh: { select: { status: true, bhxhNumber: true, monthlySalaryVnd: true } },
      },
      take: 500,
    });
  }
}
