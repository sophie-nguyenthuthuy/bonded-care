import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString } from 'class-validator';

export class GeneratePayoutBatchDto {
  @ApiProperty() @IsDateString() periodFrom!: string;
  @ApiProperty() @IsDateString() periodTo!: string;
}

export class MarkPayoutPaidDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() providerTxnId?: string;
}
