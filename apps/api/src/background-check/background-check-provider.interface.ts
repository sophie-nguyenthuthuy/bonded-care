import type { BackgroundCheckType } from '@prisma/client';

export interface BackgroundCheckRequest {
  helperProfileId: string;
  type: BackgroundCheckType;
}

export interface BackgroundCheckResult {
  providerReference: string;
  status: 'PENDING' | 'CLEAR' | 'FLAGGED' | 'FAILED';
  documentUrl?: string;
  redFlags?: Record<string, unknown>;
  validUntil?: Date;
}

export const BG_CHECK_PROVIDER = Symbol('BG_CHECK_PROVIDER');

export interface BackgroundCheckProvider {
  readonly name: string;
  request(req: BackgroundCheckRequest): Promise<BackgroundCheckResult>;
}
