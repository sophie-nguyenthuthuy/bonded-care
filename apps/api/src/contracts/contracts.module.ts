import { Module } from '@nestjs/common';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';
import { HtmlContractRenderer } from './html-contract.renderer';
import { CONTRACT_RENDERER } from './contract-renderer.interface';

@Module({
  controllers: [ContractsController],
  providers: [
    ContractsService,
    HtmlContractRenderer,
    { provide: CONTRACT_RENDERER, useExisting: HtmlContractRenderer },
  ],
  exports: [ContractsService],
})
export class ContractsModule {}
