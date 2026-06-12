import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { BhxhEmployerEntity } from '@prisma/client';

export class RegisterBhxhDto {
  @ApiProperty() @IsString() helperProfileId!: string;
  @ApiProperty({ description: '10-digit Vietnamese social insurance number' })
  @Matches(/^\d{10}$/, { message: 'bhxhNumber must be exactly 10 digits' })
  bhxhNumber!: string;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(0) monthlySalaryVnd!: number;
  @ApiProperty({ enum: BhxhEmployerEntity, required: false })
  @IsOptional()
  @IsEnum(BhxhEmployerEntity)
  employerEntity?: BhxhEmployerEntity;
}

export class ListContributionsQueryDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() registrationId?: string;
  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2024)
  @Max(2100)
  periodYear?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  periodMonth?: number;
}

export class MarkContributionPaidDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() receiptUrl?: string;
}
