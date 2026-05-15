import { Module } from '@nestjs/common';
import { env } from '../config/env';
import { HelpersModule } from '../helpers/helpers.module';
import { BackgroundCheckController } from './background-check.controller';
import { BackgroundCheckService } from './background-check.service';
import { MockBackgroundCheckAdapter } from './mock.adapter';
import { LyLichTuPhapAdapter } from './ly-lich-tu-phap.adapter';
import { BG_CHECK_PROVIDER } from './background-check-provider.interface';

@Module({
  imports: [HelpersModule],
  controllers: [BackgroundCheckController],
  providers: [
    BackgroundCheckService,
    MockBackgroundCheckAdapter,
    LyLichTuPhapAdapter,
    {
      provide: BG_CHECK_PROVIDER,
      useFactory: (mock: MockBackgroundCheckAdapter, real: LyLichTuPhapAdapter) =>
        env.BG_CHECK_PROVIDER === 'LY_LICH_TU_PHAP' ? real : mock,
      inject: [MockBackgroundCheckAdapter, LyLichTuPhapAdapter],
    },
  ],
  exports: [BackgroundCheckService],
})
export class BackgroundCheckModule {}
