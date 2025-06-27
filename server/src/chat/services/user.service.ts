import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../utils/prisma.service';

interface OnlineUser {
  userId: number;
  socketId: string;
  joinedAt: Date;
}

@Injectable()
export class UserService {
  private logger: Logger = new Logger('UserService');
  private onlineUsers: Map<number, OnlineUser> = new Map(); // userId -> user info
  private userSockets: Map<string, number> = new Map(); // socketId -> userId

  constructor(private readonly prisma: PrismaService) {}

  addOnlineUser(userId: number, socketId: string) {
    this.onlineUsers.set(userId, { userId, socketId, joinedAt: new Date() });
    this.userSockets.set(socketId, userId);
    this.logger.log(`User ${userId} is now online (socket: ${socketId})`);
  }

  removeOnlineUser(userId: number, socketId: string) {
    this.onlineUsers.delete(userId);
    this.userSockets.delete(socketId);
    this.logger.log(`User ${userId} is now offline (socket: ${socketId})`);
  }

  getOnlineUsers(): number[] {
    return Array.from(this.onlineUsers.keys());
  }

  getUserIdBySocket(socketId: string): number | undefined {
    return this.userSockets.get(socketId);
  }

  getSocketIdByUser(userId: number): string | undefined {
    const user = this.onlineUsers.get(userId);
    return user?.socketId;
  }

  // Stub for notifying status changes (to be implemented in gateway)
  notifyUserStatusChange(userId: number, status: 'online' | 'offline') {
    // To be implemented in gateway using server instance
  }

  async setUserOnline(userId: number) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { isOnline: true }
    });
  }

  async setUserOffline(userId: number, lastSeen: Date) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { isOnline: false, lastSeen }
    });
  }

  async getOnlineUsersWithLastSeen(): Promise<{ userId: number, lastSeen: Date | null }[]> {
    const userIds = this.getOnlineUsers();
    if (userIds.length === 0) return [];
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, lastSeen: true }
    });
    return users.map(u => ({ userId: u.id, lastSeen: u.lastSeen }));
  }

  isUserOnline(userId: number): boolean {
    return this.onlineUsers.has(userId);
  }
} 