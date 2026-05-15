import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { CertificationType } from '@prisma/client';

export class IssueCertificationDto {
  @ApiProperty() @IsString() helperProfileId!: string;
  @ApiProperty({ enum: CertificationType }) @IsEnum(CertificationType) type!: CertificationType;
  @ApiProperty() @IsString() issuer!: string;
  @ApiProperty() @IsString() certificateNo!: string;
  @ApiProperty() @IsDateString() issuedAt!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsDateString() expiresAt?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() documentUrl?: string;
}
