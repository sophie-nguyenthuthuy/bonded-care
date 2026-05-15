import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { computeMonthlyContribution } from '../bhxh/bhxh.constants';
import type { GeneratePayoutBatchDto, MarkPayoutPaidDto } from './dto';

const PLATFORM_FEE_BPS = 1500; // 15% platform fee on gross helper earnings.

@Injectable()
export class PayoutsService {
  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string) {
    return this.prisma.payout.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { helper: { include: { user: { select: { fullName: true } } } } },
    });
  }

  /**
   * Generate one Payout row per helper for the given window, summing up all
   * COMPLETED bookings in that window. BHXH employee contribution is deducted
   * from the helper's net.
   */
  async generateBatch(orgId: string, dto: GeneratePayoutBatchDto) {
    const from = new Date(dto.periodFrom);
    const to = new Date(dto.periodTo);

    const bookings = await this.prisma.booking.groupBy({
      by: ['helperProfileId'],
      where: {
        orgId,
        status: 'COMPLETED',
        completedAt: { gte: from, lte: to },
        helperProfileId: { not: null },
      },
      _sum: { totalPriceVnd: true },
    });

    const generated: string[] = [];
    for (const row of bookings) {
      if (!row.helperProfileId) continue;
      const gross = row._sum.totalPriceVnd ?? 0;
      if (gross <= 0) continue;
      const platformFee = Math.floor((gross * PLATFORM_FEE_BPS) / 10_000);
      const beforeTax = gross - platformFee;

      const reg = await this.prisma.bhxhRegistration.findUnique({
        where: { helperProfileId: row.helperProfileId },
      });
      const bhxhDeduction = reg
        ? computeMonthlyContribution(reg.monthlySalaryVnd).employeeVnd
        : 0;
      // Personal income tax simplified to 0 for household workers under the
      // PIT exemption threshold; ops can override before payout is paid.
      const taxDeduction = 0;
      const net = beforeTax - bhxhDeduction - taxDeduction;

      const payout = await this.prisma.payout.create({
        data: {
          orgId,
          helperProfileId: row.helperProfileId,
          periodFrom: from,
          periodTo: to,
          amountVnd: beforeTax,
          bhxhDeductionVnd: bhxhDeduction,
          taxDeductionVnd: taxDeduction,
          netAmountVnd: net,
          status: 'PENDING',
        },
      });
      generated.push(payout.id);
    }
    return { generated: generated.length, ids: generated };
  }

  async markPaid(orgId: string, id: string, dto: MarkPayoutPaidDto) {
    const payout = await this.prisma.payout.findFirst({ where: { id, orgId } });
    if (!payout) throw new NotFoundException('Payout not found');
    return this.prisma.payout.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date(), providerTxnId: dto.providerTxnId ?? null },
    });
  }
}
