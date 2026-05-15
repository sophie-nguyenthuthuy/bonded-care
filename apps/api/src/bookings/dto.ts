import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { BookingStatus, ServiceType } from '@prisma/client';

export class CreateBookingDto {
  @ApiProperty() @IsString() customerProfileId!: string;
  @ApiProperty() @IsString() addressId!: string;
  @ApiProperty({ enum: ServiceType }) @IsEnum(ServiceType) serviceType!: ServiceType;
  @ApiProperty() @IsDateString() startAt!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsDateString() endAt?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsObject() recurringPattern?: Record<string, unknown>;
  @ApiProperty() @Type(() => Number) @IsInt() @Min(0) totalPriceVnd!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() notesFromCustomer?: string;
}

export class AssignHelperDto {
  @ApiProperty() @IsString() helperProfileId!: string;
}

export class CancelBookingDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() reason?: string;
}

export class BookingQueryDto {
  @ApiProperty({ required: false, enum: BookingStatus })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiProperty({ required: false }) @IsOptional() @IsString() customerProfileId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() helperProfileId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsDateString() from?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsDateString() to?: string;
}
