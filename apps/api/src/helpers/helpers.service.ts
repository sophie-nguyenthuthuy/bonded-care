import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { computeTrustScore, type TrustInputs } from '@bonded-care/trust-engine';
import { PrismaService } from '../prisma/prisma.service';
import type { HelperQueryDto, UpdateHelperDto } from './dto';

@Injectable()
export class HelpersService {
  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string, q: HelperQueryDto) {
    const where: Prisma.HelperProfileWhereInput = {
      user: { orgId, deletedAt: null },
    };
    if (q.status) where.status = q.status;
    if (typeof q.minTrustScore === 'number') where.trustScore = { gte: q.minTrustScore };
    if (q.skills && q.skills.length > 0) where.skills = { hasEvery: q.skills };
    if (q.q) {
      where.OR = [
        { bio: { contains: q.q, mode: 'insensitive' } },
        { user: { fullName: { contains: q.q, mode: 'insensitive' } } },
      ];
    }
    // district filter is applied client-side via the customer's address; helpers don't
    // carry a single home district. For now, we surface the option to keep API contract
    // stable for the web filter UI and return all matches above.
    return this.prisma.helperProfile.findMany({
      where,
      orderBy: [{ trustScore: 'desc' }, { ratingAvg: 'desc' }],
      take: 100,
      include: {
        user: { select: { id: true, fullName: true, phone: true } },
        certifications: { select: { type: true, status: true, expiresAt: true } },
      },
    });
  }

  async get(orgId: string, id: string) {
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id, user: { orgId } },
      include: {
        user: { select: { id: true, fullName: true, phone: true, email: true } },
        kyc: { select: { status: true, verifiedAt: true } },
        backgroundCheck: { select: { status: true, lyLichTuPhapType: true, completedAt: true } },
        certifications: true,
        bhxh: { select: { status: true, bhxhNumber: true } },
      },
    });
    if (!helper) throw new NotFoundException('Helper not found');
    return helper;
  }

  async update(orgId: string, id: string, dto: UpdateHelperDto) {
    await this.get(orgId, id);
    return this.prisma.helperProfile.update({ where: { id }, data: dto });
  }

  /**
   * Recomputes and persists the trust score for a helper based on their current
   * KYC, background check, certifications, tenure, and ratings.
   */
  async recomputeTrustScore(helperProfileId: string): Promise<number> {
    const helper = await this.prisma.helperProfile.findUnique({
      where: { id: helperProfileId },
      include: {
        kyc: true,
        backgroundCheck: true,
        certifications: { where: { status: 'ACTIVE' } },
      },
    });
    if (!helper) throw new NotFoundException('Helper not found');

    const inputs: TrustInputs = {
      kycPassed: helper.kyc?.status === 'PASSED',
      backgroundCheckClear: helper.backgroundCheck?.status === 'CLEAR',
      activeCertificationCount: helper.certifications.length,
      tenureMonths: helper.tenureMonths,
      ratingAvg: helper.ratingAvg,
      ratingCount: helper.ratingCount,
    };
    const score = computeTrustScore(inputs);

    await this.prisma.helperProfile.update({
      where: { id: helperProfileId },
      data: { trustScore: score },
    });
    return score;
  }
}
