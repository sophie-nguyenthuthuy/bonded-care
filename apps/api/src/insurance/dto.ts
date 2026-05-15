import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PolicyType } from '@prisma/client';

export class IssuePolicyDto {
  @ApiProperty({ enum: PolicyType }) @IsEnum(PolicyType) type!: PolicyType;
  @ApiProperty() @IsString() insurer!: string;
  @ApiProperty() @IsString() policyNumber!: string;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(0) coverageVnd!: number;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(0) premiumVnd!: number;
  @ApiProperty() @IsDateString() effectiveFrom!: string;
  @ApiProperty() @IsDateString() effectiveTo!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() helperProfileId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() customerProfileId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() bookingId?: string;
}

export class FileClaimDto {
  @ApiProperty() @IsString() policyId!: string;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(0) amountVnd!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() incidentId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() notes?: string;
}
