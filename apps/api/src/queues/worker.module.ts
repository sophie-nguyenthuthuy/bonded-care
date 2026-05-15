import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { BullModule } from '@nestjs/bullmq';
import { env } from '../config/env';
import { PrismaModule } from '../prisma/prisma.module';
import { BhxhModule } from '../bhxh/bhxh.module';
import { PayoutsModule } from '../payouts/payouts.module';
import { KycPollProcessor } from './kyc-poll.processor';
import { BhxhMonthlyProcessor } from './bhxh-monthly.processor';
import { PayoutBatchProcessor } from './payout-batch.processor';
import { NotificationProcessor } from './notification.processor';
import {
  BHXH_MONTHLY_QUEUE,
  KYC_POLL_QUEUE,
  NOTIFICATION_QUEUE,
  PAYOUT_BATCH_QUEUE,
} from './queue-tokens';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: env.LOG_LEVEL,
        transport:
          env.NODE_ENV === 'development'
            ? { target: 'pino-pretty', options: { singleLine: true, colorize: true } }
            : undefined,
      },
    }),
    BullModule.forRoot({
      connection: { url: env.REDIS_URL },
      prefix: env.QUEUE_PREFIX,
    }),
    BullModule.registerQueue(
      { name: KYC_POLL_QUEUE },
      { name: BHXH_MONTHLY_QUEUE },
      { name: PAYOUT_BATCH_QUEUE },
      { name: NOTIFICATION_QUEUE },
    ),
    PrismaModule,
    BhxhModule,
    PayoutsModule,
  ],
  providers: [
    KycPollProcessor,
    BhxhMonthlyProcessor,
    PayoutBatchProcessor,
    NotificationProcessor,
  ],
})
export class WorkerModule {}
