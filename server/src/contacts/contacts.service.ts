import { Injectable } from '@nestjs/common';
import { PrismaService } from '../utils/prisma.service';

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async findUsersByPhoneNumbers(phoneNumbers: string[], currentUserId: number) {
    // Remove duplicates and filter out empty/null numbers
    const uniqueNumbers = Array.from(new Set(phoneNumbers.filter(Boolean)));
    if (uniqueNumbers.length === 0) return [];
    return this.prisma.user.findMany({
      where: {
        phoneNumber: { in: uniqueNumbers },
        id: { not: currentUserId },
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
    });
  }
} 