import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../utils/prisma.service';
import { MessageType } from '@prisma/client';

@Injectable()
export class MessageService {
  constructor(private readonly prisma: PrismaService) {}

  async createMessage(messageData: any) {
    // Persist message to database
    const { conversationId, senderId, content, messageType = 'TEXT', replyToId } = messageData;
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
    return message;
  }

  async getMessagesForConversation(conversationId: number, cursor?: number, limit: number = 100) {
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
      },
    });
    // For UI, return messages in ascending order
    const ordered = messages.slice().reverse();
    const hasMore = messages.length === limit;
    const nextCursor = hasMore ? messages[messages.length - 1]?.id : null;
    return { messages: ordered, hasMore, nextCursor };
  }

  async markAsDelivered(messageId: number, userId: number) {
    // TODO: Update delivery status in database
  }

  async markAsRead(messageId: number, userId: number) {
    // TODO: Update read status in database
  }

  async markAsDeliveredToUsers(messageId: number, userIds: number[]) {
    // TODO: Update delivery status for multiple users
  }
} 