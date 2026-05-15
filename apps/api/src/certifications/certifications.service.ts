import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HelpersService } from '../helpers/helpers.service';
import type { IssueCertificationDto } from './dto';

@Injectable()
export class CertificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly helpers: HelpersService,
  ) {}

  list(orgId: string, helperProfileId?: string) {
    return this.prisma.certification.findMany({
      where: {
        helper: { user: { orgId } },
        ...(helperProfileId ? { helperProfileId } : {}),
      },
      orderBy: { issuedAt: 'desc' },
      take: 200,
    });
  }

  async issue(orgId: string, dto: IssueCertificationDto, verifiedByUserId: string) {
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id: dto.helperProfileId, user: { orgId } },
    });
    if (!helper) throw new NotFoundException('Helper not found');
    const cert = await this.prisma.certification.create({
      data: {
        helperProfileId: dto.helperProfileId,
        type: dto.type,
        issuer: dto.issuer,
        certificateNo: dto.certificateNo,
        issuedAt: new Date(dto.issuedAt),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        documentUrl: dto.documentUrl,
        verifiedBy: verifiedByUserId,
        status: 'ACTIVE',
      },
    });
    await this.helpers.recomputeTrustScore(dto.helperProfileId);
    return cert;
  }

  async revoke(orgId: string, id: string) {
    const cert = await this.prisma.certification.findFirst({
      where: { id, helper: { user: { orgId } } },
    });
    if (!cert) throw new NotFoundException('Certification not found');
    const updated = await this.prisma.certification.update({
      where: { id },
      data: { status: 'REVOKED' },
    });
    await this.helpers.recomputeTrustScore(cert.helperProfileId);
    return updated;
  }
}
