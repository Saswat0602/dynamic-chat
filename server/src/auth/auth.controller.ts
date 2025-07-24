import {
  Body,
  Controller,
  Post,
  UseGuards,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
  Get,
  ValidationPipe,
  HttpStatus,
  HttpCode,
  NotFoundException,
  Res,
  Req
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { UserService } from '../user/user.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { Response, Request } from 'express';
import { handleAuthError } from './authErrorHandler';

function isMobileClient(req: Request) {
  return req.headers['x-mobile-client'] === 'true';
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) { }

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
      handleAuthError(err, 'register');
    }
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body(new ValidationPipe({ transform: true })) verifyOtpDto: VerifyOtpDto) {
    try {
      const user = await this.userService.verifyOTP(verifyOtpDto.email, verifyOtpDto.otp);
      if (verifyOtpDto.fcmToken) {
        await this.userService.updateFcmToken(user.id, verifyOtpDto.fcmToken);
      }
      const tokens = await this.authService.login(user);
      const response = {
        status: 'success',
        message: 'OTP verified successfully',
        data: {
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }
      };
      return response;
    } catch (err) {
      handleAuthError(err, 'verify-otp');
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body(new ValidationPipe({ transform: true })) loginDto: LoginDto, @Req() req: Request) {
    try {
      const user = await this.userService.validateUser(loginDto);
      if (loginDto.fcmToken) {
        await this.userService.updateFcmToken(user.id, loginDto.fcmToken);
      }
      const tokens = await this.authService.login(user);
      const response = {
        status: 'success',
        message: 'Login successful',
        data: {
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }
      };
      return response;
    } catch (err) {
      handleAuthError(err, 'login');
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() req: Request, @Body() body: any) {
    try {
      let refreshToken: string | undefined;
      const authHeader = req.headers['authorization'];
      if (authHeader && authHeader.startsWith('Bearer ')) {
        refreshToken = authHeader.slice(7);
      } else if (body.refreshToken) {
        refreshToken = body.refreshToken;
      }
      if (!refreshToken) throw new UnauthorizedException('No refresh token');
      const tokens = await this.authService.refreshTokens(refreshToken);
      const user = await this.userService.findById(tokens.userId);
      return {
        status: 'success',
        message: 'Token refreshed successfully',
        data: {
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }
      };
    } catch (err) {
      handleAuthError(err, 'refresh');
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout() {
    try {
      return { status: 'success', message: 'Logged out' };
    } catch (err) {
      handleAuthError(err, 'logout');
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async getMe(@Req() req: Request) {
    try {
      const userId = (req.user as any).id;
      const user = await this.userService.findById(userId);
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
      handleAuthError(err, 'getMe');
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
      handleAuthError(err, 'resend-otp');
    }
  }
}
