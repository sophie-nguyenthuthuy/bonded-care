import { Injectable } from '@nestjs/common';
import { addYears } from 'date-fns';
import type {
  BackgroundCheckProvider,
  BackgroundCheckRequest,
  BackgroundCheckResult,
} from './background-check-provider.interface';

@Injectable()
export class MockBackgroundCheckAdapter implements BackgroundCheckProvider {
  readonly name = 'MOCK';

  async request(req: BackgroundCheckRequest): Promise<BackgroundCheckResult> {
    // Mock policy: helpers whose id contains "flag" come back flagged.
    const flagged = /flag/i.test(req.helperProfileId);
    return {
      providerReference: `bg-mock-${Date.now()}`,
      status: flagged ? 'FLAGGED' : 'CLEAR',
      documentUrl: 'https://example.local/mock-clearance.pdf',
      redFlags: flagged ? { kind: 'mock', details: 'simulated' } : undefined,
      validUntil: addYears(new Date(), 1),
    };
  }
}
