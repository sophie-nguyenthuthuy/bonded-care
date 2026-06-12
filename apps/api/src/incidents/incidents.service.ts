import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ReportIncidentDto, UpdateIncidentStatusDto } from './dto';

@Injectable()
export class IncidentsService {
  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string) {
    return this.prisma.incidentReport.findMany({
      where: { orgId },
      orderBy: [{ severity: 'desc' }, { openedAt: 'desc' }],
      take: 200,
      include: {
        booking: { select: { id: true, serviceType: true } },
        reportedBy: { select: { fullName: true } },
      },
    });
  }

  async report(orgId: string, reporterUserId: string, dto: ReportIncidentDto) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: dto.bookingId, orgId },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return this.prisma.incidentReport.create({
      data: {
        orgId,
        bookingId: dto.bookingId,
        reportedByUserId: reporterUserId,
        severity: dto.severity,
        category: dto.category,
        description: dto.description,
        evidenceUrls: dto.evidenceUrls ?? [],
        status: 'OPEN',
      },
    });
  }

  async updateStatus(orgId: string, id: string, dto: UpdateIncidentStatusDto) {
    const incident = await this.prisma.incidentReport.findFirst({ where: { id, orgId } });
    if (!incident) throw new NotFoundException('Incident not found');
    return this.prisma.incidentReport.update({
      where: { id },
      data: {
        status: dto.status,
        resolutionNote: dto.resolutionNote,
        resolvedAt: dto.status === 'RESOLVED' ? new Date() : null,
      },
    });
  }

  async escalate(orgId: string, id: string) {
    return this.updateStatus(orgId, id, { status: 'ESCALATED_POLICE' });
  }
}
