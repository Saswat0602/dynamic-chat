import { IsEmail, IsString, IsNotEmpty, Matches, Length, IsOptional } from 'class-validator';

export class VerifyOtpDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  @Matches(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, {
    message: 'Invalid email format'
  })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'OTP is required' })
  @Length(6, 6, { message: 'OTP must be exactly 6 characters long' })
  @Matches(/^[0-9]{6}$/, { message: 'OTP must contain only numbers' })
  otp: string;

  @IsString()
  @IsOptional()
  fcmToken?: string;
} 