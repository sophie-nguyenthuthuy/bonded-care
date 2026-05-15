import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateReviewDto {
  @ApiProperty() @IsString() bookingId!: string;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(1) @Max(5) rating!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() comment?: string;
}

export class HideReviewDto {
  @ApiProperty() @IsString() reason!: string;
}
