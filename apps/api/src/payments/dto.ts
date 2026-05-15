import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreatePaymentIntentDto {
  @ApiProperty() @IsString() bookingId!: string;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) amountVnd!: number;
  @ApiProperty() @IsString() orderInfo!: string;
}

export class RefundDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) amountVnd!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() reason?: string;
}
