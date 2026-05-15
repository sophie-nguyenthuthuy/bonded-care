import { randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { FileClaimDto, IssuePolicyDto } from './dto';

@Injectable()
export class InsuranceService {
  constructor(private readonly prisma: PrismaService) {}

  listPolicies(orgId: string) {
    return this.prisma.insurancePolicy.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  issuePolicy(orgId: string, dto: IssuePolicyDto) {
    return this.prisma.insurancePolicy.create({
      data: {
        orgId,
        type: dto.type,
        insurer: dto.insurer,
        policyNumber: dto.policyNumber,
        coverageVnd: dto.coverageVnd,
        premiumVnd: dto.premiumVnd,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: new Date(dto.effectiveTo),
        helperProfileId: dto.helperProfileId,
        customerProfileId: dto.customerProfileId,
        bookingId: dto.bookingId,
        status: 'ACTIVE',
      },
    });
  }

  async fileClaim(orgId: string, dto: FileClaimDto) {
    const policy = await this.prisma.insurancePolicy.findFirst({
      where: { id: dto.policyId, orgId },
    });
    if (!policy) throw new NotFoundException('Policy not found');
    const claimNumber = `CLM-${Date.now()}-${randomBytes(2).toString('hex').toUpperCase()}`;
    return this.prisma.insuranceClaim.create({
      data: {
        policyId: dto.policyId,
        incidentId: dto.incidentId,
        claimNumber,
        amountVnd: dto.amountVnd,
        status: 'SUBMITTED',
        notes: dto.notes,
      },
    });
  }
}
