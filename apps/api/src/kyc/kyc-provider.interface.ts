import type { IdType } from '@prisma/client';

export interface KycSubmitRequest {
  helperProfileId: string;
  idType: IdType;
  idNumber: string;
  idFrontUrl: string;
  idBackUrl?: string;
  selfieUrl: string;
}

export interface KycSubmitResult {
  providerReference: string;
  status: 'PENDING' | 'PASSED' | 'FAILED';
  livenessScore?: number;
  ocrPayload?: Record<string, unknown>;
  rejectReason?: string;
}

export const KYC_PROVIDER = Symbol('KYC_PROVIDER');

export interface KycProvider {
  readonly name: string;
  submit(req: KycSubmitRequest): Promise<KycSubmitResult>;
  verifyWebhookSignature(rawBody: string, signature: string): boolean;
}
