import { Module } from '@nestjs/common';
import { env } from '../config/env';
import { HelpersModule } from '../helpers/helpers.module';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { MockKycAdapter } from './mock.adapter';
import { VnptEkycAdapter } from './vnpt-ekyc.adapter';
import { KYC_PROVIDER } from './kyc-provider.interface';

@Module({
  imports: [HelpersModule],
  controllers: [KycController],
  providers: [
    KycService,
    MockKycAdapter,
    VnptEkycAdapter,
    {
      provide: KYC_PROVIDER,
      useFactory: (mock: MockKycAdapter, vnpt: VnptEkycAdapter) => {
        switch (env.KYC_PROVIDER) {
          case 'VNPT_EKYC':
            return vnpt;
          case 'FPT_EKYC':
            // FPT adapter would slot in here once implemented; fall back to VNPT shape.
            return vnpt;
          default:
            return mock;
        }
      },
      inject: [MockKycAdapter, VnptEkycAdapter],
    },
  ],
  exports: [KycService],
})
export class KycModule {}
