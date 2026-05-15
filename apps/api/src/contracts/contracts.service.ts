import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CONTRACT_RENDERER, type ContractRenderer } from './contract-renderer.interface';
import type { GenerateContractDto, SignContractDto } from './dto';

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CONTRACT_RENDERER) private readonly renderer: ContractRenderer,
  ) {}

  async generate(orgId: string, dto: GenerateContractDto) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: dto.bookingId, orgId },
      include: {
        customer: { include: { user: true } },
        helper: { include: { user: true } },
      },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (!booking.helper) throw new BadRequestException('Booking has no assigned helper');

    const contract = await this.prisma.contract.upsert({
      where: { bookingId: booking.id },
      create: {
        bookingId: booking.id,
        orgId,
        version: 1,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        status: 'DRAFT',
      },
      update: {
        version: { increment: 1 },
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        status: 'DRAFT',
        customerSignedAt: null,
        helperSignedAt: null,
        platformSignedAt: null,
      },
    });

    const rendered = await this.renderer.render({
      booking,
      contract,
      customer: booking.customer.user,
      helper: booking.helper,
    });

    // In production, upload `rendered.pdfBytes` to S3 / MinIO and store the URL.
    const pdfUrl = `s3://${env_S3_PREFIX()}/contracts/${contract.id}-v${contract.version}.pdf`;

    return this.prisma.contract.update({
      where: { id: contract.id },
      data: { pdfUrl, hashSha256: rendered.hashSha256 },
    });
  }

  async sign(orgId: string, contractId: string, dto: SignContractDto) {
    const contract = await this.prisma.contract.findFirst({ where: { id: contractId, orgId } });
    if (!contract) throw new NotFoundException('Contract not found');

    const data: Record<string, Date | string> = {};
    if (dto.party === 'customer') data.customerSignedAt = new Date();
    if (dto.party === 'helper') data.helperSignedAt = new Date();
    if (dto.party === 'platform') data.platformSignedAt = new Date();

    const merged = { ...contract, ...data };
    const allSigned =
      !!merged.customerSignedAt && !!merged.helperSignedAt && !!merged.platformSignedAt;
    if (allSigned) data.status = 'SIGNED';

    return this.prisma.contract.update({ where: { id: contractId }, data });
  }

  async terminate(orgId: string, contractId: string, reason: string) {
    const contract = await this.prisma.contract.findFirst({ where: { id: contractId, orgId } });
    if (!contract) throw new NotFoundException('Contract not found');
    return this.prisma.contract.update({
      where: { id: contractId },
      data: { status: 'TERMINATED', terminationClause: { reason, terminatedAt: new Date().toISOString() } },
    });
  }
}

function env_S3_PREFIX(): string {
  // Imported lazily to avoid pulling env into renderer surface area.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../config/env').env.S3_BUCKET;
}
