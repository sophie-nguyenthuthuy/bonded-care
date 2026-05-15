import { createHmac } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { env } from '../config/env';
import { timingSafeEqualHex } from '../common/utils/crypto';
import type { KycProvider, KycSubmitRequest, KycSubmitResult } from './kyc-provider.interface';

/**
 * VNPT eKYC adapter — endpoint shape based on public partner integration guide.
 * The real HTTP call is left out (no external IO during tests / scaffolding);
 * once the live credentials and base URL are configured, replace the
 * `simulate()` call below with a fetch to the partner API.
 */
@Injectable()
export class VnptEkycAdapter implements KycProvider {
  readonly name = 'VNPT_EKYC';
  private readonly logger = new Logger(VnptEkycAdapter.name);

  async submit(req: KycSubmitRequest): Promise<KycSubmitResult> {
    this.logger.log(`Queueing VNPT eKYC submission for helper ${req.helperProfileId}`);
    // Real-world: POST to https://api.idg.vnpt.vn/ekyc/v1/identity/{id_card,liveness}
    // with multipart/form-data of the URLs (or pre-fetched bytes). We return PENDING and
    // expect the webhook to deliver the verdict.
    return {
      providerReference: `vnpt-${req.helperProfileId}-${Date.now()}`,
      status: 'PENDING',
    };
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    // VNPT signs as: sha256_hmac(secret, raw_body)
    const expected = createHmac('sha256', env.KYC_WEBHOOK_SECRET).update(rawBody).digest('hex');
    return timingSafeEqualHex(expected, signature);
  }
}
