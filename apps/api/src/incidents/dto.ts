import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { IncidentCategory, IncidentSeverity, IncidentStatus } from '@prisma/client';

export class ReportIncidentDto {
  @ApiProperty() @IsString() bookingId!: string;
  @ApiProperty({ enum: IncidentSeverity }) @IsEnum(IncidentSeverity) severity!: IncidentSeverity;
  @ApiProperty({ enum: IncidentCategory }) @IsEnum(IncidentCategory) category!: IncidentCategory;
  @ApiProperty() @IsString() @MinLength(10) description!: string;
  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  evidenceUrls?: string[];
}

export class UpdateIncidentStatusDto {
  @ApiProperty({ enum: IncidentStatus }) @IsEnum(IncidentStatus) status!: IncidentStatus;
  @ApiProperty({ required: false }) @IsOptional() @IsString() resolutionNote?: string;
}
