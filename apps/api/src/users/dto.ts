import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { Role } from '@prisma/client';

const VN_PHONE_REGEX = /^(\+?84|0)(\d{9,10})$/;

export class CreateUserDto {
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty() @IsString() @MinLength(1) fullName!: string;
  @ApiProperty() @IsString() @MinLength(8) password!: string;
  @ApiProperty({ enum: Role }) @IsEnum(Role) role!: Role;
  @ApiProperty({ required: false }) @IsOptional() @Matches(VN_PHONE_REGEX) phone?: string;
}

export class UpdateUserDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() fullName?: string;
  @ApiProperty({ required: false }) @IsOptional() @Matches(VN_PHONE_REGEX) phone?: string;
  @ApiProperty({ required: false, enum: Role }) @IsOptional() @IsEnum(Role) role?: Role;
}

export class UserQueryDto {
  @ApiProperty({ required: false, enum: Role }) @IsOptional() @IsEnum(Role) role?: Role;
  @ApiProperty({ required: false }) @IsOptional() @IsString() q?: string;
}
