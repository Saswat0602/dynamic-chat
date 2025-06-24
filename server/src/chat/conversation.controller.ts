import { Controller, Get, Post, Body, Param, Request } from '@nestjs/common';
import { ConversationService } from './services/conversation.service';
import { CreatePersonalConversationDto } from './dto/create-personal-conversation.dto';
import { CreateGroupConversationDto } from './dto/create-group-conversation.dto';
import { AddGroupMemberDto } from './dto/add-group-member.dto';
import { RemoveGroupMemberDto } from './dto/remove-group-member.dto';

@Controller('conversations')
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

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
    return this.conversationService.createOrGetPersonalConversation(userId, dto);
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
    return this.conversationService.addGroupMember(Number(id), userId, dto.memberId);
  }

  // Remove a member from a group conversation
  @Post(':id/remove-member')
  async removeGroupMember(@Request() req, @Param('id') id: string, @Body() dto: RemoveGroupMemberDto) {
    const userId = req.user.id;
    return this.conversationService.removeGroupMember(Number(id), userId, dto.memberId);
  }

  // Leave a group conversation
  @Post(':id/leave')
  async leaveGroup(@Request() req, @Param('id') id: string) {
    const userId = req.user.id;
    return this.conversationService.leaveGroup(Number(id), userId);
  }
} 