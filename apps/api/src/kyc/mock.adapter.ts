import { Injectable } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { env } from '../config/env';
import { timingSafeEqualHex } from '../common/utils/crypto';
import type { KycProvider, KycSubmitRequest, KycSubmitResult } from './kyc-provider.interface';

/**
 * Local-dev mock. Passes any submission where the selfie URL ends with `/passed`
 * (or any URL containing `pass`). Useful for fixtures and tests.
 */
@Injectable()
export class MockKycAdapter implements KycProvider {
  readonly name = 'MOCK';

  async submit(req: KycSubmitRequest): Promise<KycSubmitResult> {
    const wouldPass = /pass/i.test(req.selfieUrl);
    return {
      providerReference: `mock-${Date.now()}`,
      status: wouldPass ? 'PASSED' : 'PENDING',
      livenessScore: wouldPass ? 0.97 : 0.42,
      ocrPayload: { idType: req.idType, idNumberLast4: req.idNumber.slice(-4) },
    };
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const expected = createHmac('sha256', env.KYC_WEBHOOK_SECRET).update(rawBody).digest('hex');
    return timingSafeEqualHex(expected, signature);
  }
}
