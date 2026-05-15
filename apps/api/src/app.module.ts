import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { env } from './config/env';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { TenancyModule } from './tenancy/tenancy.module';
import { UsersModule } from './users/users.module';
import { HelpersModule } from './helpers/helpers.module';
import { KycModule } from './kyc/kyc.module';
import { BackgroundCheckModule } from './background-check/background-check.module';
import { CertificationsModule } from './certifications/certifications.module';
import { TrainingModule } from './training/training.module';
import { BookingsModule } from './bookings/bookings.module';
import { ContractsModule } from './contracts/contracts.module';
import { CamerasModule } from './cameras/cameras.module';
import { IncidentsModule } from './incidents/incidents.module';
import { InsuranceModule } from './insurance/insurance.module';
import { BhxhModule } from './bhxh/bhxh.module';
import { PaymentsModule } from './payments/payments.module';
import { PayoutsModule } from './payouts/payouts.module';
import { ReviewsModule } from './reviews/reviews.module';
import { AuditModule } from './audit/audit.module';
import { AdminModule } from './admin/admin.module';
import { HealthModule } from './health/health.module';
import { TenancyInterceptor } from './tenancy/tenancy.interceptor';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: env.LOG_LEVEL,
        transport:
          env.NODE_ENV === 'development'
            ? { target: 'pino-pretty', options: { singleLine: true, colorize: true } }
            : undefined,
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            '*.password',
            '*.passwordHash',
            '*.credentials',
            '*.secret',
            '*.idNumber',
            '*.bhxhNumber',
            '*.streamUrlEncrypted',
          ],
          censor: '[REDACTED]',
        },
        autoLogging: { ignore: (req) => req.url === '/health' || req.url === '/health/ready' },
      },
    }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 20 },
      { name: 'long', ttl: 60_000, limit: 300 },
    ]),
    BullModule.forRoot({
      connection: { url: env.REDIS_URL },
      prefix: env.QUEUE_PREFIX,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
      },
    }),
    PrismaModule,
    AuditModule,
    AuthModule,
    TenancyModule,
    UsersModule,
    HelpersModule,
    KycModule,
    BackgroundCheckModule,
    CertificationsModule,
    TrainingModule,
    BookingsModule,
    ContractsModule,
    CamerasModule,
    IncidentsModule,
    InsuranceModule,
    BhxhModule,
    PaymentsModule,
    PayoutsModule,
    ReviewsModule,
    AdminModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: TenancyInterceptor },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
