import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { Role } from '@prisma/client';

// Vietnamese mobile pattern: starts with 0 or +84, 9-10 digits.
const VN_PHONE_REGEX = /^(\+?84|0)(\d{9,10})$/;

export class RegisterDto {
  @ApiProperty({ example: 'Bonded Care Sài Gòn' })
  @IsString()
  @IsNotEmpty()
  organizationName!: string;

  @ApiProperty({ example: 'Nguyễn Văn A' })
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty({ example: 'admin@bonded-care.vn' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'a-very-strong-password' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ required: false, example: '0901234567' })
  @IsOptional()
  @Matches(VN_PHONE_REGEX, { message: 'Phone must be a valid Vietnamese mobile number' })
  phone?: string;

  @ApiProperty({ required: false, enum: Role, default: Role.ADMIN })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

export class LoginDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  password!: string;
}

export class RefreshDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
