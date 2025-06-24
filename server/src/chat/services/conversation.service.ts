import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../utils/prisma.service';
import { CreatePersonalConversationDto } from '../dto/create-personal-conversation.dto';
import { CreateGroupConversationDto } from '../dto/create-group-conversation.dto';

@Injectable()
export class ConversationService {
  constructor(private readonly prisma: PrismaService) {}

  private conversationMembers: Map<number, Set<number>> = new Map(); // conversationId -> Set of userIds
  private conversationTyping: Map<number, Set<number>> = new Map(); // conversationId -> Set of typing userIds

  joinConversation(conversationId: number, userId: number) {
    if (!this.conversationMembers.has(conversationId)) {
      this.conversationMembers.set(conversationId, new Set());
    }
    this.conversationMembers.get(conversationId).add(userId);
  }

  leaveConversation(conversationId: number, userId: number) {
    const members = this.conversationMembers.get(conversationId);
    if (members) {
      members.delete(userId);
      if (members.size === 0) {
        this.conversationMembers.delete(conversationId);
      }
    }
  }

  getConversationMembers(conversationId: number): number[] {
    const members = this.conversationMembers.get(conversationId);
    return members ? Array.from(members) : [];
  }

  addTypingUser(conversationId: number, userId: number) {
    if (!this.conversationTyping.has(conversationId)) {
      this.conversationTyping.set(conversationId, new Set());
    }
    this.conversationTyping.get(conversationId).add(userId);
  }

  removeTypingUser(conversationId: number, userId: number) {
    const typingUsers = this.conversationTyping.get(conversationId);
    if (typingUsers) {
      typingUsers.delete(userId);
      if (typingUsers.size === 0) {
        this.conversationTyping.delete(conversationId);
      }
    }
  }

  getTypingUsers(conversationId: number): number[] {
    const typingUsers = this.conversationTyping.get(conversationId);
    return typingUsers ? Array.from(typingUsers) : [];
  }

  // Get all conversations for a user (dashboard)
  async getUserConversations(userId: number) {
    const participantConvs = await this.prisma.conversationParticipant.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            participants: {
              include: { user: true },
            },
            lastMessage: {
              include: { sender: true },
            },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
    });

    return participantConvs.map(pc => ({
      ...pc.conversation,
      participants: pc.conversation.participants.map(p => ({
        id: p.user.id,
        name: p.user.name,
        username: p.user.username,
        profilePicture: p.user.profilePicture,
      })),
      lastMessage: pc.conversation.lastMessage
        ? {
            id: pc.conversation.lastMessage.id,
            content: pc.conversation.lastMessage.content,
            createdAt: pc.conversation.lastMessage.createdAt,
            sender: {
              id: pc.conversation.lastMessage.sender.id,
              name: pc.conversation.lastMessage.sender.name,
              profilePicture: pc.conversation.lastMessage.sender.profilePicture,
            },
          }
        : null,
    }));
  }

  // Create or get a personal conversation
  async createOrGetPersonalConversation(userId: number, dto: CreatePersonalConversationDto) {
    if (userId === dto.targetUserId) throw new BadRequestException('Cannot chat with yourself');

    // Find existing
    const existing = await this.prisma.conversation.findFirst({
      where: {
        isGroup: false,
        participants: {
          every: {
            OR: [
              { userId },
              { userId: dto.targetUserId },
            ],
          },
          some: { userId },
        },
      },
      include: {
        participants: true,
      },
    });

    if (existing) return existing;

    // Create new
    const conversation = await this.prisma.conversation.create({
      data: {
        isGroup: false,
        participants: {
          create: [
            { userId, role: 'OWNER' },
            { userId: dto.targetUserId, role: 'MEMBER' },
          ],
        },
      },
      include: { participants: true },
    });

    return conversation;
  }

  // Create a group conversation
  async createGroupConversation(userId: number, dto: CreateGroupConversationDto) {
    if (!dto.memberIds.includes(userId)) dto.memberIds.push(userId);

    // Remove duplicates
    const uniqueMemberIds = Array.from(new Set(dto.memberIds));

    const conversation = await this.prisma.conversation.create({
      data: {
        name: dto.name,
        icon: dto.icon,
        description: dto.description,
        isGroup: true,
        createdById: userId,
        participants: {
          create: uniqueMemberIds.map(id => ({
            userId: id,
            role: id === userId ? 'OWNER' : 'MEMBER',
          })),
        },
      },
      include: { participants: true },
    });

    return conversation;
  }

  // Get conversation details (with participants, last message)
  async getConversationById(conversationId: number) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        participants: { include: { user: true } },
        lastMessage: { include: { sender: true } },
      },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }
} 