import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { assertTransition, InvalidBookingTransitionError } from './state-machine';
import type {
  AssignHelperDto,
  BookingQueryDto,
  CancelBookingDto,
  CreateBookingDto,
} from './dto';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  list(orgId: string, q: BookingQueryDto) {
    const where: Prisma.BookingWhereInput = { orgId };
    if (q.status) where.status = q.status;
    if (q.customerProfileId) where.customerProfileId = q.customerProfileId;
    if (q.helperProfileId) where.helperProfileId = q.helperProfileId;
    if (q.from || q.to) {
      where.AND = [];
      if (q.from) where.AND.push({ startAt: { gte: new Date(q.from) } });
      if (q.to) where.AND.push({ startAt: { lte: new Date(q.to) } });
    }
    return this.prisma.booking.findMany({
      where,
      orderBy: { startAt: 'desc' },
      include: {
        customer: { include: { user: { select: { fullName: true, phone: true } } } },
        helper: { include: { user: { select: { fullName: true, phone: true } } } },
        address: true,
      },
      take: 200,
    });
  }

  async get(orgId: string, id: string) {
    const b = await this.prisma.booking.findFirst({
      where: { id, orgId },
      include: {
        customer: { include: { user: true } },
        helper: { include: { user: true } },
        address: true,
        contract: true,
        payments: true,
        incidents: true,
        review: true,
      },
    });
    if (!b) throw new NotFoundException('Booking not found');
    return b;
  }

  async create(orgId: string, dto: CreateBookingDto) {
    if (dto.endAt && new Date(dto.endAt) <= new Date(dto.startAt)) {
      throw new BadRequestException('endAt must be after startAt');
    }
    return this.prisma.booking.create({
      data: {
        orgId,
        customerProfileId: dto.customerProfileId,
        addressId: dto.addressId,
        serviceType: dto.serviceType,
        startAt: new Date(dto.startAt),
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        recurringPattern: (dto.recurringPattern ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        totalPriceVnd: dto.totalPriceVnd,
        notesFromCustomer: dto.notesFromCustomer,
        status: 'DRAFT',
      },
    });
  }

  async request(orgId: string, id: string) {
    return this.transition(orgId, id, 'REQUESTED');
  }

  async startMatching(orgId: string, id: string) {
    return this.transition(orgId, id, 'MATCHING');
  }

  async assignHelper(orgId: string, id: string, dto: AssignHelperDto) {
    const booking = await this.get(orgId, id);
    if (booking.status !== 'MATCHING' && booking.status !== 'REQUESTED') {
      throw new ConflictException(
        `Cannot assign helper to a booking in status ${booking.status}; must be REQUESTED or MATCHING`,
      );
    }
    const helper = await this.prisma.helperProfile.findFirst({
      where: { id: dto.helperProfileId, user: { orgId }, status: 'ACTIVE' },
    });
    if (!helper) throw new NotFoundException('Active helper not found');

    try {
      return await this.prisma.booking.update({
        where: { id },
        data: { helperProfileId: dto.helperProfileId, status: 'CONFIRMED' },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Helper already has a booking at this time');
      }
      throw err;
    }
  }

  async start(orgId: string, id: string) {
    return this.transition(orgId, id, 'IN_PROGRESS');
  }

  async complete(orgId: string, id: string) {
    return this.transition(orgId, id, 'COMPLETED', { completedAt: new Date() });
  }

  async cancel(orgId: string, id: string, dto: CancelBookingDto) {
    return this.transition(orgId, id, 'CANCELLED', {
      cancelledAt: new Date(),
      cancellationReason: dto.reason ?? null,
    });
  }

  async dispute(orgId: string, id: string) {
    return this.transition(orgId, id, 'DISPUTED');
  }

  /** Helper accepts an offered booking (MATCHING -> CONFIRMED). */
  async accept(orgId: string, id: string) {
    return this.transition(orgId, id, 'CONFIRMED');
  }

  /** Helper declines an offered booking (MATCHING -> CANCELLED). */
  async decline(orgId: string, id: string) {
    return this.transition(orgId, id, 'CANCELLED', {
      cancelledAt: new Date(),
      cancellationReason: 'Người giúp việc từ chối ca làm',
    });
  }

  private async transition(
    orgId: string,
    id: string,
    next: BookingStatus,
    extra: Prisma.BookingUncheckedUpdateInput = {},
  ) {
    const booking = await this.get(orgId, id);
    try {
      assertTransition(booking.status, next);
    } catch (err) {
      if (err instanceof InvalidBookingTransitionError) {
        throw new ConflictException(err.message);
      }
      throw err;
    }
    this.logger.log(`Booking ${id} ${booking.status} -> ${next}`);
    return this.prisma.booking.update({
      where: { id },
      data: { status: next, ...extra },
    });
  }
}
