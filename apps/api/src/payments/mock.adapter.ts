import { Injectable } from '@nestjs/common';
import type {
  CreateIntentRequest,
  CreateIntentResult,
  PaymentProvider,
  WebhookParseResult,
} from './payment-provider.interface';

@Injectable()
export class MockPaymentAdapter implements PaymentProvider {
  readonly name = 'MOCK' as const;

  async createIntent(req: CreateIntentRequest): Promise<CreateIntentResult> {
    const ref = `mock-${req.bookingId}-${Date.now()}`;
    return {
      redirectUrl: `${req.returnUrl}?ref=${ref}&status=CAPTURED&amount=${req.amountVnd}`,
      providerTxnRef: ref,
    };
  }

  verifyWebhook(params: Record<string, string>): WebhookParseResult {
    return {
      providerTxnId: params.ref ?? 'mock-unknown',
      amountVnd: Number(params.amount ?? 0),
      status: params.status === 'CAPTURED' ? 'CAPTURED' : 'FAILED',
      rawPayload: params,
    };
  }
}
