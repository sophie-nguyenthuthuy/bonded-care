import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

export class GenerateContractDto {
  @ApiProperty() @IsString() bookingId!: string;
  @ApiProperty() @IsDateString() effectiveFrom!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsDateString() effectiveTo?: string;
}

export class SignContractDto {
  @ApiProperty({ enum: ['customer', 'helper', 'platform'] })
  @IsIn(['customer', 'helper', 'platform'])
  party!: 'customer' | 'helper' | 'platform';
}
