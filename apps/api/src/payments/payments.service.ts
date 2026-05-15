import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PaymentProvider as PaymentProviderEnum } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { env } from '../config/env';
import {
  PAYMENT_PROVIDER,
  type PaymentProvider as PaymentProviderAdapter,
} from './payment-provider.interface';
import type { CreatePaymentIntentDto, RefundDto } from './dto';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProviderAdapter,
  ) {}

  async createIntent(orgId: string, dto: CreatePaymentIntentDto, ipAddr: string) {
    const booking = await this.prisma.booking.findFirst({ where: { id: dto.bookingId, orgId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.customerProfileId == null) throw new BadRequestException('Booking has no customer');

    const intent = await this.provider.createIntent({
      bookingId: dto.bookingId,
      amountVnd: dto.amountVnd,
      orderInfo: dto.orderInfo,
      ipAddr,
      returnUrl: env.VNPAY_RETURN_URL,
    });

    const payment = await this.prisma.payment.create({
      data: {
        orgId,
        bookingId: dto.bookingId,
        payerCustomerProfileId: booking.customerProfileId,
        provider: this.provider.name as PaymentProviderEnum,
        providerTxnId: intent.providerTxnRef,
        amountVnd: dto.amountVnd,
        status: 'PENDING',
      },
    });
    return { paymentId: payment.id, redirectUrl: intent.redirectUrl };
  }

  /**
   * Webhook handler. The adapter is responsible for HMAC verification —
   * if the signature is bad it throws BadRequestException.
   */
  async handleWebhook(params: Record<string, string>) {
    const parsed = this.provider.verifyWebhook(params);
    // Find the in-flight payment by providerTxnId (the adapter's txn-ref).
    const payment = await this.prisma.payment.findFirst({
      where: {
        provider: this.provider.name as PaymentProviderEnum,
        providerTxnId: parsed.providerTxnId.split('-').slice(0, -1).join('-') || parsed.providerTxnId,
      },
    });
    if (!payment) {
      // Some gateways (VNPay) return the original TxnRef as vnp_TxnRef rather than vnp_TransactionNo.
      const fallback = await this.prisma.payment.findFirst({
        where: { providerTxnId: parsed.providerTxnId },
      });
      if (!fallback) throw new NotFoundException('Payment not found for webhook');
      return this.applyWebhook(fallback.id, parsed);
    }
    return this.applyWebhook(payment.id, parsed);
  }

  private applyWebhook(
    paymentId: string,
    parsed: { status: 'CAPTURED' | 'FAILED'; amountVnd: number; rawPayload: Record<string, string> },
  ) {
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: parsed.status,
        paidAt: parsed.status === 'CAPTURED' ? new Date() : null,
        rawPayload: parsed.rawPayload,
      },
    });
  }

  async refund(orgId: string, paymentId: string, dto: RefundDto) {
    const payment = await this.prisma.payment.findFirst({ where: { id: paymentId, orgId } });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'CAPTURED') {
      throw new BadRequestException('Only captured payments can be refunded');
    }
    if (dto.amountVnd > payment.amountVnd) {
      throw new BadRequestException('Refund exceeds captured amount');
    }
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'REFUNDED',
        refundedAt: new Date(),
        rawPayload: { ...(payment.rawPayload as object | null ?? {}), refundReason: dto.reason ?? '' },
      },
    });
  }
}
