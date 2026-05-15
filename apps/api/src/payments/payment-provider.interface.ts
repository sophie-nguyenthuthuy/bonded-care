export interface CreateIntentRequest {
  bookingId: string;
  amountVnd: number;
  orderInfo: string;
  ipAddr: string;
  returnUrl: string;
}

export interface CreateIntentResult {
  redirectUrl: string;
  providerTxnRef: string;
}

export interface WebhookParseResult {
  providerTxnId: string;
  amountVnd: number;
  status: 'CAPTURED' | 'FAILED';
  rawPayload: Record<string, string>;
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export interface PaymentProvider {
  readonly name: 'VNPAY' | 'MOMO' | 'ZALOPAY' | 'MOCK';
  createIntent(req: CreateIntentRequest): Promise<CreateIntentResult>;
  verifyWebhook(params: Record<string, string>): WebhookParseResult;
}
