import { Injectable, Inject, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisRealtimeService {
  private readonly logger = new Logger(RedisRealtimeService.name);

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {}

  // ==================== ONLINE STATUS ====================
  
  /**
   * Set user as online
   */
  async setUserOnline(userId: number, socketId: string): Promise<void> {
    const key = `user:${userId}:online`;
    const socketKey = `socket:${socketId}:user`;
    
    // Set user online with socket ID
    await this.redis.setex(key, 300, socketId); // 5 minutes TTL
    await this.redis.setex(socketKey, 300, userId.toString());
    
    // Add to online users set
    await this.redis.sadd('online_users', userId.toString());
    
    this.logger.log(`User ${userId} set online with socket ${socketId}`);
  }

  /**
   * Set user as offline
   */
  async setUserOffline(userId: number, socketId: string): Promise<void> {
    const key = `user:${userId}:online`;
    const socketKey = `socket:${socketId}:user`;
    
    // Remove user online status
    await this.redis.del(key);
    await this.redis.del(socketKey);
    
    // Remove from online users set
    await this.redis.srem('online_users', userId.toString());
    
    this.logger.log(`User ${userId} set offline`);
  }

  /**
   * Check if user is online
   */
  async isUserOnline(userId: number): Promise<boolean> {
    const key = `user:${userId}:online`;
    const exists = await this.redis.exists(key);
    return exists === 1;
  }

  /**
   * Get all online users
   */
  async getOnlineUsers(): Promise<number[]> {
    const users = await this.redis.smembers('online_users');
    return users.map(user => parseInt(user, 10));
  }

  /**
   * Get user's socket ID
   */
  async getUserSocketId(userId: number): Promise<string | null> {
    const key = `user:${userId}:online`;
    return await this.redis.get(key);
  }

  // ==================== TYPING INDICATORS ====================

  /**
   * Set user as typing in a conversation
   */
  async setUserTyping(userId: number, conversationId: number): Promise<void> {
    const key = `typing:${conversationId}`;
    const userKey = `typing:${conversationId}:${userId}`;
    
    // Set typing status with 10 second TTL
    await this.redis.setex(userKey, 10, userId.toString());
    await this.redis.sadd(key, userId.toString());
    await this.redis.expire(key, 10);
    
    this.logger.log(`User ${userId} typing in conversation ${conversationId}`);
  }

  /**
   * Remove user typing status
   */
  async removeUserTyping(userId: number, conversationId: number): Promise<void> {
    const key = `typing:${conversationId}`;
    const userKey = `typing:${conversationId}:${userId}`;
    
    await this.redis.del(userKey);
    await this.redis.srem(key, userId.toString());
    
    this.logger.log(`User ${userId} stopped typing in conversation ${conversationId}`);
  }

  /**
   * Get typing users in a conversation
   */
  async getTypingUsers(conversationId: number): Promise<number[]> {
    const key = `typing:${conversationId}`;
    const users = await this.redis.smembers(key);
    
    // Filter out expired users
    const validUsers: number[] = [];
    for (const user of users) {
      const userId = parseInt(user, 10);
      const userKey = `typing:${conversationId}:${userId}`;
      const exists = await this.redis.exists(userKey);
      if (exists === 1) {
        validUsers.push(userId);
      } else {
        // Clean up expired user
        await this.redis.srem(key, user);
      }
    }
    
    return validUsers;
  }

  // ==================== MESSAGE DELIVERY STATUS ====================

  /**
   * Set message as delivered
   */
  async setMessageDelivered(messageId: number, userId: number): Promise<void> {
    const key = `message:${messageId}:delivered`;
    await this.redis.sadd(key, userId.toString());
    await this.redis.expire(key, 86400); // 24 hours TTL
    
    this.logger.log(`Message ${messageId} delivered to user ${userId}`);
  }

  /**
   * Set message as read
   */
  async setMessageRead(messageId: number, userId: number): Promise<void> {
    const key = `message:${messageId}:read`;
    await this.redis.sadd(key, userId.toString());
    await this.redis.expire(key, 86400); // 24 hours TTL
    
    this.logger.log(`Message ${messageId} read by user ${userId}`);
  }

  /**
   * Get message delivery status
   */
  async getMessageDeliveryStatus(messageId: number): Promise<{
    delivered: number[];
    read: number[];
  }> {
    const deliveredKey = `message:${messageId}:delivered`;
    const readKey = `message:${messageId}:read`;
    
    const [delivered, read] = await Promise.all([
      this.redis.smembers(deliveredKey),
      this.redis.smembers(readKey)
    ]);
    
    return {
      delivered: delivered.map(user => parseInt(user, 10)),
      read: read.map(user => parseInt(user, 10))
    };
  }

  // ==================== CONVERSATION STATUS ====================

  /**
   * Update conversation last activity
   */
  async updateConversationActivity(conversationId: number, userId: number): Promise<void> {
    const key = `conversation:${conversationId}:activity`;
    await this.redis.zadd(key, Date.now(), userId.toString());
    await this.redis.expire(key, 86400); // 24 hours TTL
  }

  /**
   * Get conversation participants activity
   */
  async getConversationActivity(conversationId: number): Promise<Record<number, number>> {
    const key = `conversation:${conversationId}:activity`;
    const activities = await this.redis.zrange(key, 0, -1, 'WITHSCORES');
    
    const result: Record<number, number> = {};
    for (let i = 0; i < activities.length; i += 2) {
      const userId = parseInt(activities[i], 10);
      const timestamp = parseInt(activities[i + 1], 10);
      result[userId] = timestamp;
    }
    
    return result;
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Clean up expired keys (can be called periodically)
   */
  async cleanupExpiredKeys(): Promise<void> {
    // This method can be called periodically to clean up expired keys
    // Redis TTL handles most cleanup automatically
    this.logger.log('Cleanup completed (TTL handled automatically)');
  }

  /**
   * Get Redis connection status
   */
  async getConnectionStatus(): Promise<boolean> {
    try {
      await this.redis.ping();
      return true;
    } catch (error) {
      this.logger.error('Redis connection failed:', error);
      return false;
    }
  }

  /**
   * Get Redis info
   */
  async getRedisInfo(): Promise<any> {
    try {
      const info = await this.redis.info();
      return info;
    } catch (error) {
      this.logger.error('Failed to get Redis info:', error);
      return null;
    }
  }
}
