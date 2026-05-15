import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { NOTIFICATION_QUEUE } from './queue-tokens';

interface NotificationPayload {
  channel: 'EMAIL' | 'SMS' | 'ZALO';
  to: string;
  subject?: string;
  body: string;
}

/**
 * Notifications are stubbed at this layer — the actual provider (Mailgun for
 * email, eSMS for SMS, Zalo Official Account for Zalo) is integrated as a
 * follow-up. The job is durable and retriable so we don't lose messages.
 */
@Processor(NOTIFICATION_QUEUE)
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  async process(job: Job<NotificationPayload>): Promise<{ sent: boolean }> {
    this.logger.log(
      `[${job.data.channel}] to=${redactRecipient(job.data.to)} subject=${
        job.data.subject ?? '(none)'
      } bytes=${job.data.body.length}`,
    );
    // Real send happens here. For now we no-op and return success.
    return { sent: true };
  }
}

function redactRecipient(s: string): string {
  if (s.includes('@')) {
    const [user, domain] = s.split('@');
    return `${(user ?? '').slice(0, 2)}***@${domain ?? ''}`;
  }
  return `${s.slice(0, 3)}***${s.slice(-2)}`;
}
