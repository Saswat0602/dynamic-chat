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
        sender: true,
      },
    });
    // Update conversation's lastMessageId
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageId: message.id },
    });
    console.log('[MessageService] Created message:', message.id, 'clientMessageId:', message.clientMessageId);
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

  async markAsDelivered(messageId: number, userId: number) {
    try {
      await this.prisma.messageReadStatus.create({
        data: { messageId, userId, isRead: false }
      });
    } catch (err) {
      // If unique constraint error, do nothing (record already exists)
      if (err.code !== 'P2002') throw err;
    }
  }

  async markAsRead(messageId: number, userId: number) {
    // Upsert read status (isRead: true, readAt: now)
    await this.prisma.messageReadStatus.upsert({
      where: { messageId_userId: { messageId, userId } },
      update: { isRead: true, readAt: new Date() },
      create: { messageId, userId, isRead: true, readAt: new Date() },
    });
  }

  async markAsDeliveredToUsers(messageId: number, userIds: number[]) {
    await Promise.all(userIds.map(async userId => {
      try {
        await this.prisma.messageReadStatus.create({
          data: { messageId, userId, isRead: false }
        });
      } catch (err) {
        if (err.code !== 'P2002') throw err;
      }
    }));
  }

  async getUndeliveredMessages(conversationId: number, userId: number) {
    // Messages in this conversation where there is no MessageReadStatus for this user
    return this.prisma.message.findMany({
      where: {
        conversationId,
        readStatus: {
          none: {
            userId,
          }
        }
      }
    });
  }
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