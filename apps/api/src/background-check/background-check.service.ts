import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HelpersService } from '../helpers/helpers.service';
import {
  BG_CHECK_PROVIDER,
  type BackgroundCheckProvider,
} from './background-check-provider.interface';
import type { IngestBgCheckResultDto, RequestBgCheckDto } from './dto';

@Injectable()
export class BackgroundCheckService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly helpers: HelpersService,
    @Inject(BG_CHECK_PROVIDER) private readonly provider: BackgroundCheckProvider,
  ) {}

  async request(orgId: string, dto: RequestBgCheckDto) {
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id: dto.helperProfileId, user: { orgId } },
    });
    if (!helper) throw new NotFoundException('Helper not found');

    const result = await this.provider.request({
      helperProfileId: dto.helperProfileId,
      type: dto.type,
    });
    return this.prisma.backgroundCheck.upsert({
      where: { helperProfileId: dto.helperProfileId },
      create: {
        helperProfileId: dto.helperProfileId,
        provider: this.provider.name,
        lyLichTuPhapType: dto.type,
        status: result.status,
        completedAt: result.status === 'CLEAR' ? new Date() : null,
        documentUrl: result.documentUrl,
        redFlags: (result.redFlags ?? {}) as Prisma.InputJsonValue,
        validUntil: result.validUntil,
      },
      update: {
        provider: this.provider.name,
        lyLichTuPhapType: dto.type,
        status: result.status,
        completedAt: result.status === 'CLEAR' ? new Date() : null,
        documentUrl: result.documentUrl,
        redFlags: (result.redFlags ?? {}) as Prisma.InputJsonValue,
        validUntil: result.validUntil,
      },
    });
  }

  async ingestResult(orgId: string, dto: IngestBgCheckResultDto) {
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id: dto.helperProfileId, user: { orgId } },
    });
    if (!helper) throw new NotFoundException('Helper not found');

    const updated = await this.prisma.backgroundCheck.update({
      where: { helperProfileId: dto.helperProfileId },
      data: {
        status: dto.status,
        completedAt: dto.status === 'CLEAR' || dto.status === 'FLAGGED' ? new Date() : null,
        documentUrl: dto.documentUrl,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
      },
    });
    if (dto.status === 'CLEAR') {
      await this.helpers.recomputeTrustScore(dto.helperProfileId);
    }
    return updated;
  }

  list(orgId: string) {
    return this.prisma.backgroundCheck.findMany({
      where: { helper: { user: { orgId } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}
