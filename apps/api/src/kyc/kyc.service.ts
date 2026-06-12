import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { KycStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { maskId, sha256 } from '../common/utils/crypto';
import { HelpersService } from '../helpers/helpers.service';
import { KYC_PROVIDER, type KycProvider } from './kyc-provider.interface';
import type { KycWebhookDto, SubmitKycDto } from './dto';

@Injectable()
export class KycService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly helpers: HelpersService,
    @Inject(KYC_PROVIDER) private readonly provider: KycProvider,
  ) {}

  async submit(orgId: string, dto: SubmitKycDto) {
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id: dto.helperProfileId, user: { orgId } },
    });
    if (!helper) throw new NotFoundException('Helper not found');

    const result = await this.provider.submit({
      helperProfileId: dto.helperProfileId,
      idType: dto.idType,
      idNumber: dto.idNumber,
      idFrontUrl: dto.idFrontUrl,
      idBackUrl: dto.idBackUrl,
      selfieUrl: dto.selfieUrl,
    });

    const idNumberHash = sha256(dto.idNumber);
    const masked = maskId(dto.idNumber);

    const record = await this.prisma.kycRecord.upsert({
      where: { helperProfileId: dto.helperProfileId },
      create: {
        helperProfileId: dto.helperProfileId,
        provider: this.provider.name,
        idType: dto.idType,
        idNumberHash,
        idFrontUrl: dto.idFrontUrl,
        idBackUrl: dto.idBackUrl,
        selfieUrl: dto.selfieUrl,
        livenessScore: result.livenessScore ?? null,
        ocrPayload: (result.ocrPayload ?? {}) as Prisma.InputJsonValue,
        status: result.status,
        verifiedAt: result.status === 'PASSED' ? new Date() : null,
        rejectReason: result.rejectReason ?? null,
      },
      update: {
        provider: this.provider.name,
        idType: dto.idType,
        idNumberHash,
        idFrontUrl: dto.idFrontUrl,
        idBackUrl: dto.idBackUrl,
        selfieUrl: dto.selfieUrl,
        livenessScore: result.livenessScore ?? null,
        ocrPayload: (result.ocrPayload ?? {}) as Prisma.InputJsonValue,
        status: result.status,
        verifiedAt: result.status === 'PASSED' ? new Date() : null,
        rejectReason: result.rejectReason ?? null,
      },
    });

    await this.prisma.helperProfile.update({
      where: { id: dto.helperProfileId },
      data: { nationalIdMasked: masked },
    });

    if (result.status === 'PASSED') {
      await this.helpers.recomputeTrustScore(dto.helperProfileId);
    }
    return { id: record.id, status: record.status, providerReference: result.providerReference };
  }

  status(orgId: string, helperProfileId: string) {
    return this.prisma.kycRecord.findFirst({
      where: { helperProfileId, helper: { user: { orgId } } },
      select: {
        id: true,
        status: true,
        verifiedAt: true,
        livenessScore: true,
        rejectReason: true,
        expiresAt: true,
        provider: true,
      },
    });
  }

  /** Admin review queue. Returns a flat shape for the KYC admin table. */
  async listForReview(orgId: string, status?: string) {
    const rows = await this.prisma.kycRecord.findMany({
      where: {
        helper: { user: { orgId } },
        ...(status ? { status: status as KycStatus } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        helperProfileId: true,
        idType: true,
        status: true,
        livenessScore: true,
        createdAt: true,
        helper: { select: { user: { select: { fullName: true } } } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      helperId: r.helperProfileId,
      helperName: r.helper?.user?.fullName ?? '—',
      idType: r.idType,
      status: r.status,
      livenessScore: r.livenessScore ?? 0,
      submittedAt: r.createdAt,
    }));
  }

  /** Admin approve/reject of a KYC record; recomputes the helper's trust score. */
  async decide(orgId: string, id: string, decision: 'approve' | 'reject') {
    const rec = await this.prisma.kycRecord.findFirst({
      where: { id, helper: { user: { orgId } } },
    });
    if (!rec) throw new NotFoundException('KYC record not found');
    const updated = await this.prisma.kycRecord.update({
      where: { id },
      data: {
        status: decision === 'approve' ? 'PASSED' : 'FAILED',
        verifiedAt: decision === 'approve' ? new Date() : null,
        rejectReason: decision === 'reject' ? 'Từ chối bởi quản trị viên' : null,
      },
    });
    await this.helpers.recomputeTrustScore(rec.helperProfileId);
    return { id: updated.id, status: updated.status };
  }

  /**
   * Webhook handler. Provider signs the raw body; we verify before mutation.
   */
  async handleWebhook(rawBody: string, signature: string | undefined, payload: KycWebhookDto) {
    if (!signature || !this.provider.verifyWebhookSignature(rawBody, signature)) {
      throw new BadRequestException('Invalid webhook signature');
    }
    // Find by providerReference: we put it into ocrPayload.providerReference if you want to
    // index it; for simplicity in this scaffold the verbal id is the kyc record id.
    const record = await this.prisma.kycRecord.update({
      where: { id: payload.providerReference },
      data: {
        status: payload.status,
        livenessScore: payload.livenessScore ?? null,
        verifiedAt: payload.status === 'PASSED' ? new Date() : null,
        rejectReason: payload.rejectReason ?? null,
      },
    });
    if (payload.status === 'PASSED') {
      await this.helpers.recomputeTrustScore(record.helperProfileId);
    }
    return { ok: true };
  }
}
