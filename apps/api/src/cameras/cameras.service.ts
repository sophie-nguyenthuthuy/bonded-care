import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { decrypt, encrypt } from '../common/utils/crypto';
import { assertValidStreamUrl } from './stream-prober';
import type { RegisterCameraDto } from './dto';

@Injectable()
export class CamerasService {
  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string, customerProfileId?: string) {
    return this.prisma.camera.findMany({
      where: {
        orgId,
        ...(customerProfileId ? { customerProfileId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        label: true,
        brand: true,
        streamProtocol: true,
        status: true,
        recordRetentionDays: true,
        createdAt: true,
        revokedAt: true,
        accessConsentBookingId: true,
      },
    });
  }

  async register(orgId: string, dto: RegisterCameraDto) {
    assertValidStreamUrl(dto.streamProtocol, dto.streamUrl);
    const customer = await this.prisma.customerProfile.findFirst({
      where: { id: dto.customerProfileId, user: { orgId } },
    });
    if (!customer) throw new NotFoundException('Customer profile not found');

    return this.prisma.camera.create({
      data: {
        orgId,
        customerProfileId: dto.customerProfileId,
        label: dto.label,
        brand: dto.brand,
        streamProtocol: dto.streamProtocol,
        streamUrlEncrypted: encrypt(dto.streamUrl),
        recordRetentionDays: dto.recordRetentionDays ?? 7,
        accessConsentBookingId: dto.accessConsentBookingId,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        label: true,
        brand: true,
        streamProtocol: true,
        status: true,
        recordRetentionDays: true,
      },
    });
  }

  /**
   * Returns the decrypted stream URL — restricted to ADMIN / OPS callers via
   * controller-level @Roles, and audited in the AuditLog.
   */
  async revealStreamUrl(orgId: string, id: string): Promise<string> {
    const cam = await this.prisma.camera.findFirst({ where: { id, orgId } });
    if (!cam) throw new NotFoundException('Camera not found');
    return decrypt(cam.streamUrlEncrypted);
  }

  async revoke(orgId: string, id: string) {
    const cam = await this.prisma.camera.findFirst({ where: { id, orgId } });
    if (!cam) throw new NotFoundException('Camera not found');
    return this.prisma.camera.update({
      where: { id },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
  }
}
