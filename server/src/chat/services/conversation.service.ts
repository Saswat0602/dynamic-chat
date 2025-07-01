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

  async getConversationMembers(conversationId: number): Promise<number[]> {
    // Fetch all participants from the database
    const participants = await this.prisma.conversationParticipant.findMany({
      where: { conversationId },
      select: { userId: true },
    });
    return participants.map(p => p.userId);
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
              include: {
                sender: true,
                readStatus: true,
              },
            },
            messages: {
              select: {
                id: true,
                readStatus: true,
              },
            },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
    });

    return participantConvs.map(pc => {
      const conv = pc.conversation;
      let otherUser = null;
      if (!conv.isGroup) {
        // For personal chats, find the other participant
        const other = conv.participants.find(p => p.userId !== userId)?.user;
        if (other) {
          otherUser = {
            id: other.id,
            username: other.username,
            name: other.name,
            phoneNumber: other.phoneNumber,
            profilePicture: other.profilePicture,
            lastSeen: other.lastSeen,
            isOnline: other.isOnline,
            bio: other.bio,
            statusMessage: other.statusMessage,
          };
        }
      }
      // Use unread from ConversationParticipant
      const unread = pc.unread;
      // Attach delivery/read status to lastMessage
      let lastMessage = null;
      if (conv.lastMessage) {
        const status = conv.lastMessage.readStatus || [];
        const deliveredTo = status.filter(s => s.isRead === false).map(s => s.userId);
        const readBy = status.filter(s => s.isRead === true).map(s => s.userId);
        lastMessage = {
          id: conv.lastMessage.id,
          content: conv.lastMessage.content,
          createdAt: conv.lastMessage.createdAt,
          sender: {
            id: conv.lastMessage.sender.id,
            name: conv.lastMessage.sender.name,
            profilePicture: conv.lastMessage.sender.profilePicture,
          },
          deliveryStatus: {
            isDelivered: deliveredTo.length > 0,
            deliveredTo,
            isRead: readBy.length > 0,
            readBy,
          },
          clientMessageId: conv.lastMessage.clientMessageId, // Always include clientMessageId
        };
        console.log('[ConversationService] lastMessage:', lastMessage.id, 'clientMessageId:', lastMessage.clientMessageId);
      }
      return {
        id: conv.id,
        isGroup: conv.isGroup,
        name: conv.isGroup ? conv.name : otherUser?.name,
        avatar: conv.isGroup ? conv.icon : otherUser?.profilePicture,
        otherUser: otherUser, // <-- for personal chats
        lastMessage,
        participants: conv.participants.map(p => ({
          id: p.user.id,
          name: p.user.name,
          username: p.user.username,
          profilePicture: p.user.profilePicture,
          isSelf: p.user.id === userId,
        })),
        updatedAt: conv.updatedAt,
        unread,
      };
    });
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

  // Add a member to a group conversation
  async addGroupMember(conversationId: number, userId: number, memberId: number) {
    // Check if conversation exists and is a group
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });
    if (!conversation || !conversation.isGroup) throw new NotFoundException('Group not found');

    // Only OWNER or ADMIN can add
    const actor = conversation.participants.find(p => p.userId === userId);
    if (!actor || (actor.role !== 'OWNER' && actor.role !== 'ADMIN')) {
      throw new BadRequestException('Not authorized to add members');
    }
    // Check if already a member
    if (conversation.participants.some(p => p.userId === memberId)) {
      throw new BadRequestException('User already a member');
    }
    // Add member
    await this.prisma.conversationParticipant.create({
      data: {
        userId: memberId,
        conversationId,
        role: 'MEMBER',
      },
    });
    return { success: true };
  }

  // Remove a member from a group conversation
  async removeGroupMember(conversationId: number, userId: number, memberId: number) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });
    if (!conversation || !conversation.isGroup) throw new NotFoundException('Group not found');
    const actor = conversation.participants.find(p => p.userId === userId);
    if (!actor || (actor.role !== 'OWNER' && actor.role !== 'ADMIN')) {
      throw new BadRequestException('Not authorized to remove members');
    }
    // Cannot remove OWNER
    const target = conversation.participants.find(p => p.userId === memberId);
    if (!target) throw new NotFoundException('User not a member');
    if (target.role === 'OWNER') throw new BadRequestException('Cannot remove group owner');
    await this.prisma.conversationParticipant.delete({
      where: {
        userId_conversationId: {
          userId: memberId,
          conversationId,
        },
      },
    });
    return { success: true };
  }

  // User leaves a group conversation
  async leaveGroup(conversationId: number, userId: number) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });
    if (!conversation || !conversation.isGroup) throw new NotFoundException('Group not found');
    const participant = conversation.participants.find(p => p.userId === userId);
    if (!participant) throw new NotFoundException('Not a group member');
    if (participant.role === 'OWNER') throw new BadRequestException('Owner cannot leave group. Transfer ownership or delete group.');
    await this.prisma.conversationParticipant.delete({
      where: {
        userId_conversationId: {
          userId,
          conversationId,
        },
      },
    });
    return { success: true };
  }

  // Update group details (name, icon, description)
  async updateGroup(conversationId: number, userId: number, dto: { name?: string; icon?: string; description?: string }) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });
    if (!conversation || !conversation.isGroup) throw new NotFoundException('Group not found');
    const actor = conversation.participants.find(p => p.userId === userId);
    if (!actor || (actor.role !== 'OWNER' && actor.role !== 'ADMIN')) {
      throw new BadRequestException('Not authorized to update group');
    }
    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        name: dto.name,
        icon: dto.icon,
        description: dto.description,
      },
    });
    return updated;
  }

  // Delete a group (only OWNER)
  async deleteGroup(conversationId: number, userId: number) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });
    if (!conversation || !conversation.isGroup) throw new NotFoundException('Group not found');
    const actor = conversation.participants.find(p => p.userId === userId);
    if (!actor || actor.role !== 'OWNER') {
      throw new BadRequestException('Only owner can delete group');
    }
    // Delete all participants first (to avoid FK issues)
    await this.prisma.conversationParticipant.deleteMany({ where: { conversationId } });
    // Delete the conversation
    await this.prisma.conversation.delete({ where: { id: conversationId } });
    return { success: true };
  }

  // Increment unread for all participants except sender
  async incrementUnread(conversationId: number, senderId: number) {
    const participants = await this.prisma.conversationParticipant.findMany({
      where: { conversationId },
      select: { userId: true },
    });
    for (const p of participants) {
      if (p.userId !== senderId) {
        await this.prisma.conversationParticipant.update({
          where: { userId_conversationId: { userId: p.userId, conversationId } },
          data: { unread: { increment: 1 } },
        });
      }
    }
  }

  async resetUnread(conversationId: number, userId: number) {
    await this.prisma.conversationParticipant.update({
      where: { userId_conversationId: { userId, conversationId } },
      data: { unread: 0 },
    });
  }

  async getUnreadAndLastMessage(conversationId: number, userId: number) {
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { userId_conversationId: { userId, conversationId } },
      select: { unread: true },
    });
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        lastMessage: {
          include: {
            sender: true,
            readStatus: true,
          },
        },
      },
    });
    let lastMessage = null;
    if (conversation?.lastMessage) {
      const status = conversation.lastMessage.readStatus || [];
      const deliveredTo = status.filter(s => s.isRead === false).map(s => s.userId);
      const readBy = status.filter(s => s.isRead === true).map(s => s.userId);
      lastMessage = {
        id: conversation.lastMessage.id,
        content: conversation.lastMessage.content,
        createdAt: conversation.lastMessage.createdAt,
        sender: {
          id: conversation.lastMessage.sender.id,
          name: conversation.lastMessage.sender.name,
          profilePicture: conversation.lastMessage.sender.profilePicture,
        },
        deliveryStatus: {
          isDelivered: deliveredTo.length > 0,
          deliveredTo,
          isRead: readBy.length > 0,
          readBy,
        },
        clientMessageId: conversation.lastMessage.clientMessageId, // Always include clientMessageId
      };
      console.log('[ConversationService] lastMessage:', lastMessage.id, 'clientMessageId:', lastMessage.clientMessageId);
    }
    return {
      unread: participant?.unread || 0,
      lastMessage,
    };
  }
} 