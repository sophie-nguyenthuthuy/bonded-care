import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { IdType } from '@prisma/client';

export class SubmitKycDto {
  @ApiProperty() @IsString() helperProfileId!: string;
  @ApiProperty({ enum: IdType }) @IsEnum(IdType) idType!: IdType;
  @ApiProperty() @IsString() @MinLength(8) idNumber!: string;
  @ApiProperty() @IsString() idFrontUrl!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() idBackUrl?: string;
  @ApiProperty() @IsString() selfieUrl!: string;
}

export class KycWebhookDto {
  @ApiProperty() @IsString() providerReference!: string;
  @ApiProperty() @IsString() status!: 'PASSED' | 'FAILED';
  @ApiProperty({ required: false }) @IsOptional() livenessScore?: number;
  @ApiProperty({ required: false }) @IsOptional() rejectReason?: string;
}
