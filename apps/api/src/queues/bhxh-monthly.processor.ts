import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { BhxhService } from '../bhxh/bhxh.service';
import { BHXH_MONTHLY_QUEUE } from './queue-tokens';

interface BhxhMonthlyPayload {
  orgId: string;
  year: number;
  month: number;
}

@Processor(BHXH_MONTHLY_QUEUE)
export class BhxhMonthlyProcessor extends WorkerHost {
  private readonly logger = new Logger(BhxhMonthlyProcessor.name);

  constructor(private readonly bhxh: BhxhService) {
    super();
  }

  async process(job: Job<BhxhMonthlyPayload>): Promise<{ generated: number }> {
    const { orgId, year, month } = job.data;
    const result = await this.bhxh.generateMonthlyBatch(orgId, year, month);
    this.logger.log(`BHXH monthly batch ${year}-${month} for org ${orgId}: ${result.generated} rows`);
    return { generated: result.generated };
  }
}
