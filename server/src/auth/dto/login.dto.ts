import { IsEmail, IsString, IsNotEmpty, Matches, IsOptional } from 'class-validator';

export class LoginDto {
  @IsNotEmpty({ message: 'Email or phone number is required' })
  @IsString()
  identifier: string; // Can be either email or phone number

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.])[A-Za-z\d@$!%*?&.]{8,}$/, {
    message: 'Invalid password format'
  })
  password: string;

  @IsString()
  @IsOptional()
  fcmToken?: string;
}
