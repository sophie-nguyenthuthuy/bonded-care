import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { CameraBrand, StreamProtocol } from '@prisma/client';

export class RegisterCameraDto {
  @ApiProperty() @IsString() customerProfileId!: string;
  @ApiProperty() @IsString() label!: string;
  @ApiProperty({ enum: CameraBrand }) @IsEnum(CameraBrand) brand!: CameraBrand;
  @ApiProperty({ enum: StreamProtocol }) @IsEnum(StreamProtocol) streamProtocol!: StreamProtocol;
  @ApiProperty() @IsString() streamUrl!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() accessConsentBookingId?: string;
  @ApiProperty({ required: false, minimum: 1, maximum: 90 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  recordRetentionDays?: number;
}
