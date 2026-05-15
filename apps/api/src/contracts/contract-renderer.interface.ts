import type { Booking, Contract, HelperProfile, User } from '@prisma/client';

export interface ContractRenderInput {
  booking: Booking;
  contract: Contract;
  customer: User;
  helper: HelperProfile & { user: User };
}

export interface ContractRenderResult {
  pdfBytes: Buffer;
  htmlSource: string;
  hashSha256: string;
}

export const CONTRACT_RENDERER = Symbol('CONTRACT_RENDERER');

export interface ContractRenderer {
  render(input: ContractRenderInput): Promise<ContractRenderResult>;
}
