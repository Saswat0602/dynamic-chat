import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../utils/prisma.service';
import * as bcrypt from 'bcrypt';
import { MailerService } from '../mailer/mailer.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UserService {
  constructor(
    private prisma: PrismaService,
    private mailService: MailerService,
  ) { }

  private async generateUsername(name: string): Promise<string> {
    const baseName = name.toLowerCase().replace(/\s+/g, '');
    const randomNum = Math.floor(Math.random() * 9000) + 1000;
    const username = `@${baseName}${randomNum}`;
    const existingUser = await this.prisma.user.findUnique({
      where: { username },
    });
    if (!existingUser) {
      return username;
    }
    const secondRandomNum = Math.floor(Math.random() * 9000) + 1000;
    const secondUsername = `@${baseName}${secondRandomNum}`;
    const secondExistingUser = await this.prisma.user.findUnique({
      where: { username: secondUsername },
    });
    if (!secondExistingUser) {
      return secondUsername;
    }
    const timestamp = Date.now().toString().slice(-4);
    return `@${baseName}${timestamp}`;
  }

  async createUserWithOTP(data: {
    email: string;
    password: string;
    name: string;
    phoneNumber?: string;
  }) {
    const { email, password, name, phoneNumber } = data;

    if (!password) {
      throw new BadRequestException('Password is required');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const username = await this.generateUsername(name);

    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        username,
        phoneNumber,
        isActive: false,
        otpCode,
        otpExpiresAt,
        isOnline: false,
        lastSeen: new Date(),
      },
    });

    // Fire-and-forget email sending
    this.mailService.sendOTPEmail(email, otpCode)
      .catch((err) => {
        console.error('[DEBUG] Failed to send OTP email:', err);
      });

    return user;
  }

  async validateUser({ identifier, password }: { identifier: string; password: string }) {
    const trimmedIdentifier = identifier.trim();
    const isEmail = /^[^\s@]+@[^-\s@]+\.[^\s@]+$/.test(trimmedIdentifier);
    const user = await this.prisma.user.findFirst({
      where: isEmail ? { email: trimmedIdentifier } : { phoneNumber: trimmedIdentifier },
      select: {
        id: true,
        email: true,
        username: true,
        password: true,
        name: true,
        phoneNumber: true,
        profilePicture: true,
        bio: true,
        statusMessage: true,
        isOnline: true,
        lastSeen: true,
        fcmToken: true,
        isActive: true,
        isVerified: true,
        createdAt: true
      }
    });

    if (!user) {
      throw new UnauthorizedException(
        isEmail
          ? 'No account found with this email address'
          : 'No account found with this phone number'
      );
    }

    if (!user.isVerified) {
      throw new UnauthorizedException('User not verified. Please verify your account via OTP.');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Incorrect password');

    if (!user.isActive) {
      const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
      const newExpiry = new Date(Date.now() + 15 * 60 * 1000);

      await this.prisma.user.update({
        where: isEmail ? { email: trimmedIdentifier } : { phoneNumber: trimmedIdentifier },
        data: {
          otpCode: newOtp,
          otpExpiresAt: newExpiry,
        },
      });

      if (isEmail) await this.mailService.sendOTPEmail(trimmedIdentifier, newOtp);

      throw new UnauthorizedException('Account not verified. A new OTP has been sent.');
    }

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async findById(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        phoneNumber: true,
        profilePicture: true,
        bio: true,
        statusMessage: true,
        isOnline: true,
        lastSeen: true,
        fcmToken: true,
        createdAt: true,
        isActive: true,
        isVerified: true,
        gender: true,
        birthday: true,
        location: true,
        website: true,
        coverTheme: true,
      }
    });
  }

  async verifyOTP(email: string, otp: string) {
    const trimmedEmail = email.trim();
    const user = await this.prisma.user.findUnique({ where: { email: trimmedEmail } });

    if (
      !user ||
      String(user.otpCode) !== String(otp) ||
      !user.otpExpiresAt ||
      user.otpExpiresAt < new Date()
    ) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    const updatedUser = await this.prisma.user.update({
      where: { email: trimmedEmail },
      data: {
        isActive: true,
        isVerified: true,
        otpCode: null,
        otpExpiresAt: null,
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        phoneNumber: true,
        profilePicture: true,
        bio: true,
        statusMessage: true,
        isOnline: true,
        lastSeen: true,
        fcmToken: true,
        createdAt: true,
        isActive: true,
        isVerified: true
      }
    });

    return updatedUser;
  }

  async initiatePasswordReset(email: string) {
    const trimmedEmail = email.trim();
    const user = await this.prisma.user.findUnique({ where: { email: trimmedEmail } });
    if (!user) throw new NotFoundException('User not found');

    const resetOtpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetOtpExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiry

    await this.prisma.user.update({
      where: { email: trimmedEmail },
      data: {
        resetOtpCode,
        resetOtpExpiresAt,
      },
    });

    await this.mailService.sendResetOTPEmail(trimmedEmail, resetOtpCode);

    return true;
  }

  async resetPassword(email: string, otp: string, newPassword: string) {
    const trimmedEmail = email.trim();
    const user = await this.prisma.user.findFirst({
      where: {
        email: trimmedEmail,
        resetOtpCode: otp,
        resetOtpExpiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!user) throw new UnauthorizedException('Invalid or expired OTP');

    const hashed = await bcrypt.hash(newPassword, 10);
    return this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashed,
        resetOtpCode: null,
        resetOtpExpiresAt: null,
      },
    });
  }

  async updateUser(id: number, updateUserDto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Only allow updating name, bio, and profilePicture
    const allowedFields: (keyof UpdateUserDto)[] = [
      'name', 'bio', 'profilePicture', 'gender', 'birthday', 'location', 'website', 'coverTheme'
    ];
    const safeUpdate: Partial<UpdateUserDto> = {};
    for (const key of allowedFields) {
      if (updateUserDto[key] !== undefined) {
        safeUpdate[key] = updateUserDto[key];
      }
    }

    const updateResult = await this.prisma.user.update({
      where: { id },
      data: safeUpdate,
    });
    return updateResult;
  }

  async updateUserOTP(email: string) {
    const trimmedEmail = email.trim();
    const user = await this.prisma.user.findUnique({ where: { email: trimmedEmail } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const newExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    const updatedUser = await this.prisma.user.update({
      where: { email: trimmedEmail },
      data: {
        otpCode: newOtp,
        otpExpiresAt: newExpiry,
      },
    });

    await this.mailService.sendOTPEmail(trimmedEmail, newOtp);
    return updatedUser;
  }

  async updateFcmToken(userId: number, fcmToken: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken },
    });
  }

  async searchUsers(query: string, currentUserId: number, skip: number, take: number) {
    return this.prisma.user.findMany({
      where: {
        AND: [
          { id: { not: currentUserId } },
          {
            OR: [
              { username: { contains: query, mode: 'insensitive' } },
              { name: { contains: query, mode: 'insensitive' } },
              { phoneNumber: { contains: query, mode: 'insensitive' } },
            ],
          },
        ],
      },
      select: {
        id: true,
        username: true,
        name: true,
        phoneNumber: true,
        profilePicture: true,
        lastSeen: true,
        isOnline: true,
        bio: true,
        statusMessage: true,
      },
      skip,
      take: 20, 
    });
  }
}
