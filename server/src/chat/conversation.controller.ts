import { Controller, Get, Post, Body, Param, Request, Patch, Delete, UseGuards, Query } from '@nestjs/common';
import { ConversationService } from './services/conversation.service';
import { GroupService } from './services/group.service';
import { CreatePersonalConversationDto } from './dto/create-personal-conversation.dto';
import { CreateGroupConversationDto } from './dto/create-group-conversation.dto';
import { AddGroupMemberDto } from './dto/add-group-member.dto';
import { RemoveGroupMemberDto } from './dto/remove-group-member.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MessageService } from './services/message.service';

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationController {
  constructor(
    private readonly conversationService: ConversationService,
    private readonly groupService: GroupService,
    private readonly messageService: MessageService,
  ) {}

  // Get all conversations for current user
  @Get()
  async getUserConversations(@Request() req) {
    const userId = req.user.id;
    return this.conversationService.getUserConversations(userId);
  }

  // Create or get a personal conversation
  @Post('personal')
  async createOrGetPersonal(@Request() req, @Body() dto: CreatePersonalConversationDto) {
    const userId = req.user.id;
    console.log('[ConversationController] createOrGetPersonal called:', { userId, targetUserId: dto.targetUserId });
    try {
      return await this.conversationService.createOrGetPersonalConversation(userId, dto);
    } catch (err) {
      console.error('[ConversationController] Error in createOrGetPersonal:', err?.message || err);
      throw err;
    }
  }

  // Create a group conversation
  @Post('group')
  async createGroup(@Request() req, @Body() dto: CreateGroupConversationDto) {
    const userId = req.user.id;
    return this.conversationService.createGroupConversation(userId, dto);
  }

  // Get conversation details
  @Get(':id')
  async getConversation(@Param('id') id: string) {
    return this.conversationService.getConversationById(Number(id));
  }

  // Add a member to a group conversation
  @Post(':id/add-member')
  async addGroupMember(@Request() req, @Param('id') id: string, @Body() dto: AddGroupMemberDto) {
    const userId = req.user.id;
    return this.groupService.addGroupMember(Number(id), userId, dto.memberId);
  }

  // Remove a member from a group conversation
  @Post(':id/remove-member')
  async removeGroupMember(@Request() req, @Param('id') id: string, @Body() dto: RemoveGroupMemberDto) {
    const userId = req.user.id;
    return this.groupService.removeGroupMember(Number(id), userId, dto.memberId);
  }

  // Leave a group conversation
  @Post(':id/leave')
  async leaveGroup(@Request() req, @Param('id') id: string) {
    const userId = req.user.id;
    return this.groupService.leaveGroup(Number(id), userId);
  }

  // Update group details (name, icon, description)
  @Patch(':id/group')
  async updateGroup(@Request() req, @Param('id') id: string, @Body() dto: UpdateGroupDto) {
    const userId = req.user.id;
    return this.groupService.updateGroup(Number(id), userId, dto);
  }

  // Delete a group
  @Delete(':id/group')
  async deleteGroup(@Request() req, @Param('id') id: string) {
    const userId = req.user.id;
    return this.groupService.deleteGroup(Number(id), userId);
  }

  // Store a new message for a conversation
  @Post(':id/messages')
  async sendMessage(@Request() req, @Param('id') id: string, @Body() body: any) {
    // body: { content, messageType, replyToId }
    const userId = req.user.id;
    const message = await this.messageService.createMessage({
      conversationId: Number(id),
      senderId: userId,
      content: body.content,
      messageType: body.messageType,
      replyToId: body.replyToId,
    });
    return message;
  }

  // Get all messages for a conversation (paginated)
  @Get(':id/messages')
  async getMessages(
    @Request() req,
    @Param('id') id: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string
  ) {
    try {
      return await this.messageService.getMessagesForConversation(
        Number(id),
        cursor ? Number(cursor) : undefined,
        limit ? Number(limit) : 100,
        req.user.id
      );
    } catch (err) {
      return { error: 'Failed to fetch messages', details: err?.message || err };
    }
  }
} 