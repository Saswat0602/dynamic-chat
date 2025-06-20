import { Injectable } from '@nestjs/common';

@Injectable()
export class ConversationService {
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
} 