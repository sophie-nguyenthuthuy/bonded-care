import { Module } from '@nestjs/common';
import { env } from '../config/env';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { MockPaymentAdapter } from './mock.adapter';
import { VnpayAdapter } from './vnpay.adapter';
import { PAYMENT_PROVIDER } from './payment-provider.interface';

@Module({
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    MockPaymentAdapter,
    VnpayAdapter,
    {
      provide: PAYMENT_PROVIDER,
      useFactory: (mock: MockPaymentAdapter, vnpay: VnpayAdapter) => {
        return env.PAYMENT_PROVIDER === 'VNPAY' ? vnpay : mock;
      },
      inject: [MockPaymentAdapter, VnpayAdapter],
    },
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
