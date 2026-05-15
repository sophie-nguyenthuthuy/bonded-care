import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { KYC_POLL_QUEUE } from './queue-tokens';

interface KycPollPayload {
  helperProfileId: string;
}

/**
 * Polls KYC records that have been PENDING for too long and marks them EXPIRED
 * after 7 days so they can be retried.
 */
@Processor(KYC_POLL_QUEUE)
export class KycPollProcessor extends WorkerHost {
  private readonly logger = new Logger(KycPollProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<KycPollPayload>): Promise<{ status: string }> {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const updated = await this.prisma.kycRecord.updateMany({
      where: { helperProfileId: job.data.helperProfileId, status: 'PENDING', createdAt: { lt: cutoff } },
      data: { status: 'EXPIRED' },
    });
    this.logger.log(`KYC poll for ${job.data.helperProfileId}: expired ${updated.count}`);
    return { status: 'ok' };
  }
}
