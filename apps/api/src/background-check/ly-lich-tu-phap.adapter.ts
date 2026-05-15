import { Injectable, Logger } from '@nestjs/common';
import type {
  BackgroundCheckProvider,
  BackgroundCheckRequest,
  BackgroundCheckResult,
} from './background-check-provider.interface';

/**
 * Stub for the Sở Tư pháp (Department of Justice) workflow. Today this is a
 * manual process where the helper presents their Phiếu Lý lịch Tư pháp at our
 * onboarding office; ops uploads the PDF and marks the record clear. This
 * adapter returns PENDING and the result is delivered out-of-band via the
 * ingest endpoint.
 */
@Injectable()
export class LyLichTuPhapAdapter implements BackgroundCheckProvider {
  readonly name = 'LY_LICH_TU_PHAP';
  private readonly logger = new Logger(LyLichTuPhapAdapter.name);

  async request(req: BackgroundCheckRequest): Promise<BackgroundCheckResult> {
    this.logger.log(`Created manual Lý lịch Tư pháp request for ${req.helperProfileId} (${req.type})`);
    return {
      providerReference: `llp-${req.helperProfileId}-${Date.now()}`,
      status: 'PENDING',
    };
  }
}
