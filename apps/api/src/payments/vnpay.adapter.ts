import { BadRequestException, Injectable } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { env } from '../config/env';
import { timingSafeEqualHex } from '../common/utils/crypto';
import type {
  CreateIntentRequest,
  CreateIntentResult,
  PaymentProvider,
  WebhookParseResult,
} from './payment-provider.interface';

/**
 * VNPay (Vietnam's largest gateway) integration. We implement the actual
 * SHA512-HMAC signature flow per VNPay's published sandbox docs. The HTTP
 * call to the sandbox/production gateway is the consumer's responsibility —
 * we hand back the redirect URL.
 */
@Injectable()
export class VnpayAdapter implements PaymentProvider {
  readonly name = 'VNPAY' as const;
  private readonly BASE_URL = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';

  async createIntent(req: CreateIntentRequest): Promise<CreateIntentResult> {
    const createDate = vnpDate(new Date());
    const txnRef = `${req.bookingId}-${Date.now()}`;
    const params: Record<string, string> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: env.VNPAY_TMN_CODE,
      vnp_Amount: String(req.amountVnd * 100), // VNPay expects amount × 100
      vnp_CurrCode: 'VND',
      vnp_TxnRef: txnRef,
      vnp_OrderInfo: req.orderInfo,
      vnp_OrderType: 'other',
      vnp_Locale: 'vn',
      vnp_ReturnUrl: req.returnUrl,
      vnp_IpAddr: req.ipAddr,
      vnp_CreateDate: createDate,
    };
    const signed = signVnpParams(params, env.VNPAY_HASH_SECRET);
    const query = toQueryString(signed);
    return {
      redirectUrl: `${this.BASE_URL}?${query}`,
      providerTxnRef: txnRef,
    };
  }

  /**
   * VNPay webhook signature verification.
   *
   * Algorithm:
   *   1. Strip vnp_SecureHash + vnp_SecureHashType from query params.
   *   2. Sort the remaining params alphabetically.
   *   3. URL-encode values RFC 3986-style.
   *   4. HMAC-SHA512(secret, urlEncoded("k=v&k=v&..."))
   *   5. Compare to vnp_SecureHash with a timing-safe compare.
   */
  verifyWebhook(params: Record<string, string>): WebhookParseResult {
    const provided = params['vnp_SecureHash'];
    if (!provided) throw new BadRequestException('Missing vnp_SecureHash');
    const filtered: Record<string, string> = {};
    for (const [k, v] of Object.entries(params)) {
      if (k === 'vnp_SecureHash' || k === 'vnp_SecureHashType') continue;
      filtered[k] = v;
    }
    const expected = hmacSha512(env.VNPAY_HASH_SECRET, toQueryString(sortParams(filtered)));
    if (!timingSafeEqualHex(expected.toLowerCase(), provided.toLowerCase())) {
      throw new BadRequestException('Invalid VNPay signature');
    }
    const code = params['vnp_ResponseCode'];
    const rawAmount = params['vnp_Amount'] ?? '0';
    const txnId = params['vnp_TransactionNo'] ?? params['vnp_TxnRef'] ?? '';
    return {
      providerTxnId: txnId,
      amountVnd: Math.floor(Number(rawAmount) / 100),
      status: code === '00' ? 'CAPTURED' : 'FAILED',
      rawPayload: params,
    };
  }
}

function vnpDate(d: Date): string {
  // Asia/Ho_Chi_Minh has no DST; VNPay wants yyyyMMddHHmmss in local time.
  const tz = 7 * 60; // +07:00
  const local = new Date(d.getTime() + (tz - d.getTimezoneOffset()) * 60_000);
  return local.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
}

function sortParams(params: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(params).sort()) {
    out[k] = params[k] as string;
  }
  return out;
}

function toQueryString(params: Record<string, string>): string {
  return Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%20/g, '+')}`)
    .join('&');
}

function hmacSha512(secret: string, payload: string): string {
  return createHmac('sha512', secret).update(payload, 'utf8').digest('hex');
}

function signVnpParams(params: Record<string, string>, secret: string): Record<string, string> {
  const sorted = sortParams(params);
  const signed = { ...sorted, vnp_SecureHash: hmacSha512(secret, toQueryString(sorted)) };
  return signed;
}
