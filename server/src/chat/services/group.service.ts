import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../utils/prisma.service';

@Injectable()
export class GroupService {
  constructor(private readonly prisma: PrismaService) {}

  // Add a member to a group conversation
  async addGroupMember(conversationId: number, userId: number, memberId: number) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { participants: true },
    });
    if (!conversation || !conversation.isGroup) throw new NotFoundException('Group not found');
    const actor = conversation.participants.find(p => p.userId === userId);
    if (!actor || (actor.role !== 'OWNER' && actor.role !== 'ADMIN')) {
      throw new BadRequestException('Not authorized to add members');
    }
    if (conversation.participants.some(p => p.userId === memberId)) {
      throw new BadRequestException('User already a member');
    }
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
    await this.prisma.conversationParticipant.deleteMany({ where: { conversationId } });
    await this.prisma.conversation.delete({ where: { id: conversationId } });
    return { success: true };
  }
} 