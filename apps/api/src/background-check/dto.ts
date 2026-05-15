import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { BackgroundCheckStatus, BackgroundCheckType } from '@prisma/client';

export class RequestBgCheckDto {
  @ApiProperty() @IsString() helperProfileId!: string;
  @ApiProperty({ enum: BackgroundCheckType }) @IsEnum(BackgroundCheckType) type!: BackgroundCheckType;
}

export class IngestBgCheckResultDto {
  @ApiProperty() @IsString() helperProfileId!: string;
  @ApiProperty({ enum: BackgroundCheckStatus })
  @IsEnum(BackgroundCheckStatus)
  status!: BackgroundCheckStatus;
  @ApiProperty({ required: false }) @IsOptional() @IsString() documentUrl?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsDateString() validUntil?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() notes?: string;
}
