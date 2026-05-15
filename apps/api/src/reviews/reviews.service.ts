import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HelpersService } from '../helpers/helpers.service';
import type { CreateReviewDto, HideReviewDto } from './dto';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly helpers: HelpersService,
  ) {}

  async create(orgId: string, reviewerUserId: string, dto: CreateReviewDto) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: dto.bookingId, orgId },
      include: { customer: { include: { user: true } }, helper: { include: { user: true } } },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'COMPLETED') {
      throw new BadRequestException('Reviews are only available for COMPLETED bookings');
    }

    const customerUserId = booking.customer.user.id;
    const helperUserId = booking.helper?.user.id;
    if (!helperUserId) throw new BadRequestException('Booking has no helper to review');

    let revieweeUserId: string;
    if (reviewerUserId === customerUserId) {
      revieweeUserId = helperUserId;
    } else if (reviewerUserId === helperUserId) {
      revieweeUserId = customerUserId;
    } else {
      throw new ForbiddenException('Only the customer or helper involved may review this booking');
    }

    const review = await this.prisma.review.create({
      data: {
        bookingId: dto.bookingId,
        reviewerUserId,
        revieweeUserId,
        rating: dto.rating,
        comment: dto.comment,
      },
    });

    // If the customer reviewed the helper, refresh the helper's rating aggregates
    // and trust score.
    if (booking.helper && revieweeUserId === helperUserId) {
      const agg = await this.prisma.review.aggregate({
        where: { revieweeUserId: helperUserId, isHidden: false },
        _avg: { rating: true },
        _count: { _all: true },
      });
      await this.prisma.helperProfile.update({
        where: { id: booking.helper.id },
        data: {
          ratingAvg: agg._avg.rating ?? 0,
          ratingCount: agg._count._all,
        },
      });
      await this.helpers.recomputeTrustScore(booking.helper.id);
    }
    return review;
  }

  async hide(orgId: string, id: string, dto: HideReviewDto) {
    const review = await this.prisma.review.findFirst({
      where: { id, booking: { orgId } },
    });
    if (!review) throw new NotFoundException('Review not found');
    return this.prisma.review.update({
      where: { id },
      data: { isHidden: true, hiddenReason: dto.reason },
    });
  }

  list(orgId: string, helperUserId?: string) {
    return this.prisma.review.findMany({
      where: {
        booking: { orgId },
        ...(helperUserId ? { revieweeUserId: helperUserId } : {}),
        isHidden: false,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
