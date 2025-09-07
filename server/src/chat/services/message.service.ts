import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../utils/prisma.service';
import { MessageType } from '@prisma/client';

@Injectable()
export class MessageService {
  constructor(private readonly prisma: PrismaService) { }

  async createMessage(messageData: any) {
    // Persist message to database
    const { conversationId, senderId, content, messageType = 'TEXT', replyToId, clientMessageId } = messageData;
    // Ensure type is a valid enum value
    const allowedTypes = ['TEXT', 'IMAGE', 'FILE'];
    let type = (typeof messageType === 'string' ? messageType : String(messageType)).toUpperCase();
    if (!allowedTypes.includes(type)) type = 'TEXT';
    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId,
        content,
        type: type as MessageType,
        replyToId,
        clientMessageId,
      },
      include: {
        sender: {
          select: {
            id: true,
            email: true,
            username: true,
            name: true,
            lastSeen: true,
          },
        },
      },
    });
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageId: message.id },
    });
    return message;
  }

  async getMessagesForConversation(conversationId: number, cursor?: number, limit: number = 100, requestingUserId?: number) {
    const messages = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor && {
        cursor: { id: cursor },
        skip: 1,
      }),
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            profilePicture: true,
            username: true,
          },
        },
        readStatus: true, // Include all read/delivery statuses
      },
    });
    // For UI, return messages in ascending order
    const ordered = messages.slice().reverse();
    const hasMore = messages.length === limit;
    const nextCursor = hasMore ? messages[messages.length - 1]?.id : null;
    // Attach delivery/read info for the requesting user and all participants
    const messagesWithStatus = ordered.map(msg => {
      const status = msg.readStatus || [];
      // For the requesting user
      const myStatus = status.find(s => s.userId === requestingUserId) || {};
      // For the sender, get who has read/delivered
      const deliveredTo = status.filter(s => s.isRead === false).map(s => s.userId);
      const readBy = status.filter(s => s.isRead === true).map(s => s.userId);
      return {
        ...msg,
        deliveryStatus: {
          isDelivered: deliveredTo.length > 0,
          deliveredTo,
          isRead: readBy.length > 0,
          readBy,
          myStatus,
        },
      };
    });
    return { messages: messagesWithStatus, hasMore, nextCursor };
  }

  // --- NEW: Find message by clientMessageId (UUID) ---
  async findByClientMessageId(clientMessageId: string) {
    if (!clientMessageId) {
      throw new Error('clientMessageId must be provided and not null/undefined');
    }
    return await this.prisma.message.findUnique({
      where: { clientMessageId },
      include: { sender: true },
    });
  }

  // --- UPDATED: Mark as delivered using clientMessageId with security validation ---
  async markAsDeliveredByClientId(clientMessageId: string, userId: number) {
    const message = await this.findByClientMessageId(clientMessageId);
    if (!message) throw new Error('Message not found');
    
    // SECURITY: Verify user is a participant in the conversation
    const isParticipant = await this.prisma.conversationParticipant.findUnique({
      where: { 
        userId_conversationId: { 
          userId, 
          conversationId: message.conversationId 
        } 
      }
    });
    
    if (!isParticipant) {
      throw new Error('Unauthorized: User is not a participant in this conversation');
    }
    
    // SECURITY: Don't allow marking own messages as delivered to self
    if (message.senderId === userId) {
      throw new Error('Cannot mark own message as delivered to self');
    }
    
    try {
      await this.prisma.messageReadStatus.create({
        data: { messageId: message.id, userId, isRead: false }
      });
    } catch (err) {
      if (err.code !== 'P2002') throw err;
    }
  }

  // --- UPDATED: Mark as read using clientMessageId with security validation ---
  async markAsReadByClientId(clientMessageId: string, userId: number): Promise<boolean> {
    const message = await this.findByClientMessageId(clientMessageId);
    if (!message) throw new Error('Message not found');
    
    // SECURITY: Verify user is a participant in the conversation
    const isParticipant = await this.prisma.conversationParticipant.findUnique({
      where: { 
        userId_conversationId: { 
          userId, 
          conversationId: message.conversationId 
        } 
      }
    });
    
    if (!isParticipant) {
      throw new Error('Unauthorized: User is not a participant in this conversation');
    }
    
    // SECURITY: Don't allow marking own messages as read by self
    if (message.senderId === userId) {
      throw new Error('Cannot mark own message as read by self');
    }
    
    // Check if already read
    const existing = await this.prisma.messageReadStatus.findUnique({
      where: { messageId_userId: { messageId: message.id, userId } },
    });
    if (existing && existing.isRead) {
      return false;
    }
    await this.prisma.messageReadStatus.upsert({
      where: { messageId_userId: { messageId: message.id, userId } },
      update: { isRead: true, readAt: new Date() },
      create: { messageId: message.id, userId, isRead: true, readAt: new Date() },
    });
    return true;
  }

  // --- UPDATED: Mark as delivered to users using clientMessageId ---
  async markAsDeliveredToUsersByClientId(clientMessageId: string, userIds: number[]) {
    const message = await this.findByClientMessageId(clientMessageId);
    if (!message) throw new Error('Message not found');
    await Promise.all(userIds.map(async userId => {
      try {
        await this.prisma.messageReadStatus.create({
          data: { messageId: message.id, userId, isRead: false }
        });
      } catch (err) {
        if (err.code !== 'P2002') throw err;
      }
    }));
  }

  async getUndeliveredMessages(conversationId: number, userId: number) {
    // Messages in this conversation where there is no MessageReadStatus for this user
    // AND have a clientMessageId (to avoid errors when processing delivery)
    return this.prisma.message.findMany({
      where: {
        conversationId,
        clientMessageId: { not: null },
        readStatus: {
          none: {
            userId,
          }
        }
      }
    });
  }

  // --- UPDATED: Find by clientMessageId for chat logic ---
  async findById(messageId: number) {
    return await this.prisma.message.findUnique({
      where: { id: messageId },
      include: {
        sender: true,
        // include other relations as needed
      }
    });
  }
} 