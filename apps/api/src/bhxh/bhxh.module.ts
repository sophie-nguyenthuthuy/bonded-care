import { Module } from '@nestjs/common';
import { BhxhController } from './bhxh.controller';
import { BhxhService } from './bhxh.service';

@Module({
  controllers: [BhxhController],
  providers: [BhxhService],
  exports: [BhxhService],
})
export class BhxhModule {}
