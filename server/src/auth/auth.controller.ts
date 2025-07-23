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
  async verifyOtp(@Body(new ValidationPipe({ transform: true })) verifyOtpDto: VerifyOtpDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const user = await this.userService.verifyOTP(verifyOtpDto.email, verifyOtpDto.otp);

      // Update FCM token if provided
      if (verifyOtpDto.fcmToken) {
        await this.userService.updateFcmToken(user.id, verifyOtpDto.fcmToken);
      }

      const tokens = await this.authService.login(user);
      if (isMobileClient(req)) {
        return {
          status: 'success',
          message: 'OTP verified successfully',
          data: {
            user,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
          }
        };
      } else {
        res.cookie('refreshToken', tokens.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
          path: '/auth/refresh',
          maxAge: 30 * 24 * 60 * 60 * 1000,
        });
        console.log('[Set-Cookie] /verify-otp:', res.getHeader('Set-Cookie'));
        return {
          status: 'success',
          message: 'OTP verified successfully',
          data: {
            user,
            accessToken: tokens.accessToken,
          }
        };
      }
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
  async login(@Body(new ValidationPipe({ transform: true })) loginDto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const user = await this.userService.validateUser(loginDto);

      if (loginDto.fcmToken) {
        await this.userService.updateFcmToken(user.id, loginDto.fcmToken);
      }

      const tokens = await this.authService.login(user);
      if (isMobileClient(req)) {
        return {
          status: 'success',
          message: 'Login successful',
          data: {
            user,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
          }
        };
      } else {
        res.cookie('refreshToken', tokens.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
          path: '/auth/refresh',
          maxAge: 30 * 24 * 60 * 60 * 1000,
        });
        console.log('[Set-Cookie] /login:', res.getHeader('Set-Cookie'));
        return {
          status: 'success',
          message: 'Login successful',
          data: {
            user,
            accessToken: tokens.accessToken,
          }
        };
      }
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
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() body: any) {
    console.log('--- /auth/refresh called ---');
    console.log('Headers:', req.headers);
    console.log('Cookies:', (req as any).cookies);
    console.log('Body:', body);
    let refreshToken: string | undefined;
    if (isMobileClient(req)) {
      refreshToken = body.refreshToken;
    } else {
      refreshToken = (req as any).cookies?.['refreshToken'];
    }
    console.log('Extracted refreshToken:', refreshToken);
    if (!refreshToken) throw new UnauthorizedException('No refresh token');
    const tokens = await this.authService.refreshTokens(refreshToken);
    const user = await this.userService.findById(tokens.userId);
    if (!isMobileClient(req)) {
      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        path: '/auth/refresh',
        maxAge: 30 * 24 * 60 * 60 * 1000,
      });
      console.log('[Set-Cookie] /refresh:', res.getHeader('Set-Cookie'));
    }
    return {
      status: 'success',
      message: 'Token refreshed successfully',
      data: {
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      }
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('refreshToken', { path: '/auth/refresh' });
    return { status: 'success', message: 'Logged out' };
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
