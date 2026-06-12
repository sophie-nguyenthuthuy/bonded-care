import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { computeTrustScore, WEIGHTS, type TrustInputs } from '@bonded-care/trust-engine';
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

    const recentReviews = await this.prisma.review.findMany({
      where: { revieweeUserId: helper.userId, isHidden: false },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, rating: true, comment: true, createdAt: true },
    });

    const kycPassed = helper.kyc?.status === 'PASSED';
    const bgCheckClear = helper.backgroundCheck?.status === 'CLEAR';
    const activeCerts = helper.certifications.filter((c) => c.status === 'ACTIVE');

    // Transparent, auditable trust breakdown using the same WEIGHTS the engine scores with.
    const certPts = Math.min(WEIGHTS.certificationCap, activeCerts.length * WEIGHTS.certificationsPer);
    const tenurePts = Math.min(WEIGHTS.tenureCap, Math.max(0, helper.tenureMonths) * WEIGHTS.tenurePerMonth);
    const trustBreakdown = [
      { label: 'eKYC (CCCD + selfie)', value: kycPassed ? WEIGHTS.kyc : 0 },
      { label: 'Lý lịch tư pháp', value: bgCheckClear ? WEIGHTS.backgroundCheck : 0 },
      { label: `Chứng chỉ (${activeCerts.length})`, value: Math.round(certPts) },
      { label: `Thâm niên (${helper.tenureMonths} tháng)`, value: Math.round(tenurePts) },
    ];

    // Flatten to the shape the web profile page consumes.
    return {
      id: helper.id,
      fullName: helper.user.fullName,
      photoUrl: helper.photoUrl,
      bio: helper.bio,
      yearsExperience: helper.yearsExperience,
      hourlyRateVnd: helper.hourlyRateVnd,
      trustScore: helper.trustScore,
      trustBreakdown,
      skills: helper.skills,
      languages: helper.languages,
      ratingAvg: helper.ratingAvg,
      ratingCount: helper.ratingCount,
      tenureMonths: helper.tenureMonths,
      district: helper.hometownProvince ?? null,
      kycPassed,
      bgCheckClear,
      bhxhActive: helper.bhxh?.status === 'ACTIVE',
      certifications: activeCerts.map((c) => ({
        id: c.id,
        type: c.type,
        issuer: c.issuer,
        expiresAt: c.expiresAt,
      })),
      recentReviews: recentReviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment ?? '',
        createdAt: r.createdAt,
      })),
    };
  }

  async update(orgId: string, id: string, dto: UpdateHelperDto) {
    await this.get(orgId, id);
    return this.prisma.helperProfile.update({ where: { id }, data: dto });
  }

  /** Onboarding checklist for the currently-authenticated helper (their own profile). */
  async getOnboardingStatus(orgId: string, userId: string) {
    const helper = await this.prisma.helperProfile.findFirst({
      where: { user: { id: userId, orgId } },
      include: {
        kyc: { select: { status: true } },
        backgroundCheck: { select: { status: true } },
        bhxh: { select: { status: true } },
        certifications: { where: { status: 'ACTIVE' }, select: { id: true } },
      },
    });
    if (!helper) throw new NotFoundException('Helper profile not found');
    return {
      profileComplete: Boolean(helper.bio && helper.yearsExperience > 0 && helper.hourlyRateVnd > 0),
      kycStatus: helper.kyc?.status ?? 'NONE',
      bgCheckStatus: helper.backgroundCheck?.status ?? 'NONE',
      bhxhStatus: helper.bhxh?.status ?? 'NONE',
      certificationsCount: helper.certifications.length,
    };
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
