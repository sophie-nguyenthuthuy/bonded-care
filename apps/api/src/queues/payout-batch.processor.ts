import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { PayoutsService } from '../payouts/payouts.service';
import { PAYOUT_BATCH_QUEUE } from './queue-tokens';

interface PayoutBatchPayload {
  orgId: string;
  periodFrom: string;
  periodTo: string;
}

@Processor(PAYOUT_BATCH_QUEUE)
export class PayoutBatchProcessor extends WorkerHost {
  private readonly logger = new Logger(PayoutBatchProcessor.name);

  constructor(private readonly payouts: PayoutsService) {
    super();
  }

  async process(job: Job<PayoutBatchPayload>): Promise<{ generated: number }> {
    const result = await this.payouts.generateBatch(job.data.orgId, {
      periodFrom: job.data.periodFrom,
      periodTo: job.data.periodTo,
    });
    this.logger.log(`Payout batch for org ${job.data.orgId}: ${result.generated} rows`);
    return { generated: result.generated };
  }
}
