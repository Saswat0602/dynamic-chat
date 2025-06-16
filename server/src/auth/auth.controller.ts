import {
  Body,
  Controller,
  Post,
  UseGuards,
  Request,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
  Get,
  ValidationPipe,
  HttpStatus,
  HttpCode,
  NotFoundException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { UserService } from '../user/user.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body(new ValidationPipe({ transform: true })) registerDto: RegisterDto) {
    try {
      const user = await this.userService.createUserWithOTP({
        email: registerDto.email,
        password: registerDto.password,
        name: registerDto.name,
        phoneNumber: registerDto.phoneNumber,
      });
  
      return { 
        status: 'success',
        message: 'OTP sent to your email',
        data: { userId: user.id }
      };
    } catch (err) {
      // Handle Prisma unique constraint violation
      if (err instanceof PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException({
          status: 'error',
          message: 'Email already exists',
          code: 'EMAIL_EXISTS',
          statusCode: HttpStatus.BAD_REQUEST
        });
      }

      // Handle BadRequestException from UserService
      if (err instanceof BadRequestException) {
        throw new BadRequestException({
          status: 'error',
          message: err.message,
          code: 'EMAIL_EXISTS',
          statusCode: HttpStatus.BAD_REQUEST
        });
      }

      // Handle email sending errors
      if (err.message?.includes('Failed to send verification email')) {
        throw new InternalServerErrorException({
          status: 'error',
          message: 'Failed to send verification email. Please try again later.',
          code: 'EMAIL_SEND_FAILED',
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR
        });
      }

      // Handle other errors
      console.error('Register Error:', err);
      throw new InternalServerErrorException({
        status: 'error',
        message: 'Registration failed. Please try again later.',
        code: 'REGISTRATION_FAILED',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR
      });
    }
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body(new ValidationPipe({ transform: true })) verifyOtpDto: VerifyOtpDto) {
    try {
      const user = await this.userService.verifyOTP(verifyOtpDto.email, verifyOtpDto.otp);
      
      // Update FCM token if provided
      if (verifyOtpDto.fcmToken) {
        await this.userService.updateFcmToken(user.id, verifyOtpDto.fcmToken);
      }
      
      const tokens = await this.authService.login(user);
      console.log(user,"user============")
      return {
        status: 'success',
        message: 'OTP verified successfully',
        data: {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            name: user.name,
            phoneNumber: user.phoneNumber,
            profilePicture: user.profilePicture,
            bio: user.bio,
            statusMessage: user.statusMessage,
            isOnline: user.isOnline,
            lastSeen: user.lastSeen,
            fcmToken: user.fcmToken,
            createdAt: user.createdAt,
            isActive: user.isActive
          },
          ...tokens
        }
      };
    } catch (err) {
      throw new BadRequestException({
        status: 'error',
        message: err.message || 'OTP verification failed',
        code: 'OTP_VERIFICATION_FAILED'
      });
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body(new ValidationPipe({ transform: true })) loginDto: LoginDto) {
    try {
      const user = await this.userService.validateUser(loginDto);
      
      // Update FCM token if provided
      if (loginDto.fcmToken) {
        await this.userService.updateFcmToken(user.id, loginDto.fcmToken);
      }
      
      const tokens = await this.authService.login(user);
      return {
        status: 'success',
        message: 'Login successful',
        data: {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            name: user.name,
            phoneNumber: user.phoneNumber,
            profilePicture: user.profilePicture,
            bio: user.bio,
            statusMessage: user.statusMessage,
            isOnline: user.isOnline,
            lastSeen: user.lastSeen,
            fcmToken: user.fcmToken,
            createdAt: user.createdAt,
            isActive: user.isActive
          },
          ...tokens
        }
      };
    } catch (err) {
      console.error('Login Error:', err);
      if (err instanceof UnauthorizedException) throw err;
      throw new InternalServerErrorException({
        status: 'error',
        message: 'Login failed',
        code: 'LOGIN_FAILED'
      });
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body('refreshToken') refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });

      const user = await this.userService.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedException({
          status: 'error',
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      const tokens = await this.authService.login(user);
      return {
        status: 'success',
        message: 'Token refreshed successfully',
        data: tokens
      };
    } catch (err) {
      console.error('Refresh Token Error:', err);
      throw new UnauthorizedException({
        status: 'error',
        message: 'Invalid or expired refresh token',
        code: 'INVALID_REFRESH_TOKEN'
      });
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getMe(@Request() req) {
    try {
      const user = await this.userService.findById(req.user.id);
      if (!user) {
        throw new UnauthorizedException({
          status: 'error',
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }
      return {
        status: 'success',
        data: user
      };
    } catch (err) {
      throw new InternalServerErrorException({
        status: 'error',
        message: 'Failed to fetch user data',
        code: 'FETCH_USER_FAILED'
      });
    }
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  async resendOtp(@Body('email') email: string) {
    try {
      await this.userService.updateUserOTP(email);
      return {
        status: 'success',
        message: 'New OTP sent to your email',
      };
    } catch (err) {
      if (err instanceof NotFoundException) {
        throw new NotFoundException({
          status: 'error',
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }
      throw new InternalServerErrorException({
        status: 'error',
        message: 'Failed to resend OTP',
        code: 'RESEND_OTP_FAILED'
      });
    }
  }
}
