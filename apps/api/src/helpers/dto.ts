import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Gender, HelperStatus } from '@prisma/client';

export class HelperQueryDto {
  @ApiProperty({ required: false, type: [String], description: 'Filter by required skills (AND match)' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  skills?: string[];

  @ApiProperty({ required: false }) @IsOptional() @IsString() district?: string;

  @ApiProperty({ required: false }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100)
  minTrustScore?: number;

  @ApiProperty({ required: false, enum: HelperStatus })
  @IsOptional()
  @IsEnum(HelperStatus)
  status?: HelperStatus;

  @ApiProperty({ required: false }) @IsOptional() @IsString() q?: string;
}

export class UpdateHelperDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() bio?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsEnum(Gender) gender?: Gender;
  @ApiProperty({ required: false }) @IsOptional() @IsString() hometownProvince?: string;
  @ApiProperty({ required: false }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) yearsExperience?: number;
  @ApiProperty({ required: false }) @IsOptional() @Type(() => Number) @IsInt() @Min(0) hourlyRateVnd?: number;
  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skills?: string[];
  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  languages?: string[];
}
