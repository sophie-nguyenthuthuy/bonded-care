import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { CertificationType } from '@prisma/client';

export class CreateCourseDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() slug!: string;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) durationHours!: number;
  @ApiProperty({ description: 'Price in VND' })
  @Type(() => Number) @IsInt() @Min(0) priceVnd!: number;
  @ApiProperty() @IsString() syllabus!: string;
  @ApiProperty({ enum: CertificationType }) @IsEnum(CertificationType) certificationType!: CertificationType;
}

export class UpdateCourseDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() title?: string;
  @ApiProperty({ required: false }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) durationHours?: number;
  @ApiProperty({ required: false }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) priceVnd?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() syllabus?: string;
}

export class EnrollDto {
  @ApiProperty() @IsString() helperProfileId!: string;
}

export class CompleteEnrollmentDto {
  @ApiProperty() @Type(() => Number) @IsInt() @Min(0) @Max(100) score!: number;
}
