import { Injectable, Logger } from '@nestjs/common';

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
} 