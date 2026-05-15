import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { WorkerModule } from './queues/worker.module';

async function bootstrapWorker(): Promise<void> {
  const app = await NestFactory.createApplicationContext(WorkerModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  // eslint-disable-next-line no-console
  console.log('Bonded Care worker started (kyc-poll / bhxh-monthly / payout-batch / notification)');
}

bootstrapWorker().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to bootstrap worker:', err);
  process.exit(1);
});
