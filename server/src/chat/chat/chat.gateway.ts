import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../services/user.service';
import { ConversationService } from '../services/conversation.service';
import { MessageService } from '../services/message.service';
import { PrismaService } from '../../utils/prisma.service';
import { AuthService } from '../../auth/auth.service';
import { normalizeDeliveryStatus } from '../utils/message.utils';
import { NotificationService } from '../../notification/notification.service';
import { RedisRealtimeService } from '../../redis/redis-realtime.service';

interface MessageData {
  conversationId: number;
  senderId: number;
  content: string;
  messageType?: 'text' | 'image' | 'file';
  replyToId?: number;
  clientMessageId?: string;
}

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    // Allow all origins for WebSocket at the transport level to avoid Chrome CORS flakiness
    // HTTP REST CORS is still handled in main.ts
    origin: true,
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  },
  // Add socket.io specific configuration
  transports: ['polling', 'websocket'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('ChatGateway');
  private typingUsers: Map<string, { userId: number; conversationId: number; timer: NodeJS.Timeout }> = new Map();

  constructor(
    private jwtService: JwtService,
    private userService: UserService,
    private conversationService: ConversationService,
    private messageService: MessageService,
    private prisma: PrismaService,
    private authService: AuthService,
    private notificationService: NotificationService,
    private redisRealtimeService: RedisRealtimeService,
  ) {}

  // Enhanced token validation with refresh capability
  private async validateAndRefreshToken(client: Socket): Promise<{ userId: number; accessToken?: string } | null> {
    try {
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];
      if (!token) {
        return null;
      }

      try {
        const payload = await this.jwtService.verifyAsync(token);
        return { userId: payload.sub || payload.userId };
      } catch (verifyError) {
        const refreshToken = client.handshake.auth.refreshToken;
        if (!refreshToken) {
          return null;
        }

        try {
          const newTokens = await this.authService.refreshTokens(refreshToken);
          
          client.handshake.auth.token = newTokens.accessToken;
          client.handshake.auth.refreshToken = newTokens.refreshToken;
          
          client.emit('tokenRefreshed', {
            accessToken: newTokens.accessToken,
            refreshToken: newTokens.refreshToken
          });

          const newPayload = await this.jwtService.verifyAsync(newTokens.accessToken);
          return { 
            userId: newPayload.sub || newPayload.userId,
            accessToken: newTokens.accessToken 
          };
        } catch (refreshError) {
          this.logger.error('Token refresh failed:', refreshError);
          return null;
        }
      }
    } catch (error) {
      this.logger.error('Token validation error:', error);
      return null;
    }
  }

  async handleConnection(client: Socket) {
    try {
      const authResult = await this.validateAndRefreshToken(client);
      if (!authResult) {
        client.emit('authError', { message: 'Authentication failed' });
        client.disconnect();
        return;
      }

      const { userId, accessToken } = authResult;
      
      // Use Redis for online status
      await this.redisRealtimeService.setUserOnline(userId, client.id);
      
      // Also update PostgreSQL for persistence
      this.userService.addOnlineUser(userId, client.id);
      await this.userService.setUserOnline(userId);
      
      this.notifyUserStatusChange(userId, 'online', null);
      
      // Get online users from Redis (faster)
      const onlineUserIds = await this.redisRealtimeService.getOnlineUsers();
      const onlineUsers = await this.userService.getOnlineUsersWithLastSeen();
      client.emit('onlineUsers', { users: onlineUsers });
      
      this.logger.log(`User ${userId} connected with socket ${client.id}`);
      // Log the user-socket mapping using the onlineUsers map
      if (this.userService['onlineUsers']) {
        const userSocketArr = Array.from(this.userService['onlineUsers'].entries()).map(([uid, info]) => ({ userId: uid, socketId: info.socketId }));
        this.logger.log('[ChatGateway] Current user-socket map:', JSON.stringify(userSocketArr));
      }
      client.emit('connected', { message: 'Successfully connected to chat server' });
      
      // Deliver undelivered messages immediately when user connects
      await this.deliverUndeliveredMessagesForUser(userId, client);
    } catch (error) {
      this.logger.error('Connection handling failed:', error);
      client.emit('authError', { message: 'Connection failed' });
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (userId) {
      // Clear typing indicators from Redis
      await this.clearTypingIndicator(client.id);
      
      // Update Redis online status
      await this.redisRealtimeService.setUserOffline(userId, client.id);
      
      // Update PostgreSQL for persistence
      this.userService.removeOnlineUser(userId, client.id);
      const now = new Date();
      await this.userService.setUserOffline(userId, now);
      
      this.notifyUserStatusChange(userId, 'offline', now);
      this.logger.log(`User ${userId} disconnected (socket: ${client.id})`);
    }
  }

  @SubscribeMessage('userOnline')
  async handleUserOnline(@MessageBody() data: { userId: number }, @ConnectedSocket() client: Socket) {
    const authenticatedUserId = this.userService.getUserIdBySocket(client.id);
    if (authenticatedUserId !== data.userId) {
      client.emit('error', { message: 'Unauthorized action' });
      return;
    }
    this.userService.addOnlineUser(data.userId, client.id);
    this.notifyUserStatusChange(data.userId, 'online', null);
    const onlineUserIds = this.userService.getOnlineUsers();
    client.emit('onlineUsers', { users: onlineUserIds });
    await this.deliverUndeliveredMessagesForUser(data.userId, client);
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(@MessageBody() messageData: MessageData, @ConnectedSocket() client: Socket) {
    const authenticatedUserId = this.userService.getUserIdBySocket(client.id);
    if (authenticatedUserId !== messageData.senderId) {
      client.emit('error', { message: 'Unauthorized: Cannot send message as another user' });
      return;
    }
    try {
      const savedMessage = await this.messageService.createMessage(messageData);
      await this.clearTypingIndicator(client.id);
      await this.conversationService.incrementUnread(messageData.conversationId, messageData.senderId);
      const participants = await this.conversationService.getConversationMembers(messageData.conversationId);
      // Send confirmation to sender immediately
      client.emit('messageSent', { messageId: savedMessage.id, status: 'sent', clientMessageId: savedMessage.clientMessageId });
      
      // Update conversation activity in Redis
      await this.redisRealtimeService.updateConversationActivity(messageData.conversationId, messageData.senderId);
      
      const fullMessage = await this.messageService.findByClientMessageId(savedMessage.clientMessageId);
      const readStatus = await this.prisma.messageReadStatus.findMany({ where: { messageId: fullMessage.id } });
      
      // Set message as delivered to sender in Redis
      await this.redisRealtimeService.setMessageDelivered(savedMessage.id, messageData.senderId);
      
      this.server.to(client.id).emit('newMessage', {
        ...savedMessage,
        conversationId: messageData.conversationId,
        unread: 0, // Sender has no unread
        deliveryStatus: normalizeDeliveryStatus(readStatus),
      });
      // Process delivery for each participant
      this.logger.log(`[ChatGateway] Sending message ${savedMessage.id} to conversation ${messageData.conversationId} participants:`, participants);
      await this.processMessageDelivery(savedMessage, messageData.conversationId, participants);
      // Send FCM notification to all participants except sender
      for (const participantId of participants) {
        if (participantId === messageData.senderId) continue;
        try {
          // Optionally fetch sender name for notification
          let senderName = `User ${messageData.senderId}`;
          try {
            const sender = await this.prisma.user.findUnique({ where: { id: messageData.senderId }, select: { name: true } });
            if (sender && sender.name) senderName = sender.name;
          } catch {}
          await this.notificationService.sendNotification(
            participantId,
            `New message from ${senderName}`,
            messageData.content,
            { conversationId: messageData.conversationId, senderId: messageData.senderId, messageType: messageData.messageType || 'text' }
          );
        } catch (notifyErr) {
          this.logger.error(`Failed to send notification to user ${participantId}:`, notifyErr.message);
        }
      }
      this.broadcastTypingUsers(messageData.conversationId);
    } catch (error) {
      this.logger.error('Error sending message:', error);
      client.emit('error', { message: 'Failed to send message' });
    }
  }

  /**
   * New method to handle message delivery to all participants
   * regardless of whether they're in the room or not
   */
  private async processMessageDelivery(savedMessage: any, conversationId: number, participants: number[]) {
    const senderId = savedMessage.senderId;
    
    this.logger.log(`[ChatGateway] processMessageDelivery participants:`, participants, 'senderId:', senderId);
    for (const participantId of participants) {
      if (participantId === senderId) continue;
      
      const { unread } = await this.conversationService.getUnreadAndLastMessage(conversationId, participantId);
      
      const isUserOnline = this.userService.isUserOnline(participantId);
      const participantSocketId = this.userService.getSocketIdByUser(participantId);
      this.logger.log(`[ChatGateway] Checking participantId: ${participantId}, isUserOnline: ${isUserOnline}, participantSocketId: ${participantSocketId}`);
      if (isUserOnline && participantSocketId) {
        // User is online - deliver message immediately
        this.logger.log(`[ChatGateway] Emitting newMessage to user ${participantId} (socket: ${participantSocketId}): id=${savedMessage.id}, savedMessage=${savedMessage}`);
        const fullMessage = await this.messageService.findByClientMessageId(savedMessage.clientMessageId);
        const readStatus = await this.prisma.messageReadStatus.findMany({ where: { messageId: fullMessage.id } });
        this.server.to(participantSocketId).emit('newMessage', {
          ...savedMessage,
          conversationId,
          unread,
          deliveryStatus: normalizeDeliveryStatus(readStatus),
        });
        this.logger.log(`[ChatGateway] Emitted newMessage: id=${savedMessage.id}, clientMessageId=${savedMessage.clientMessageId}`);
        
        // Mark as delivered immediately for online users
        await this.messageService.markAsDeliveredByClientId(savedMessage.clientMessageId, participantId);
        
        // Notify sender about delivery
        await this.notifyMessageDelivered(savedMessage.clientMessageId, participantId, conversationId, senderId);
        
        this.logger.log(`Message ${savedMessage.id} delivered to online user ${participantId}`);
      } else {
        // User is offline - message will be delivered when they come online
        // The message is already saved in DB, so it will be picked up by deliverUndeliveredMessagesForUser
        this.logger.log(`Message ${savedMessage.id} queued for offline user ${participantId}`);
      }
    }
  }

  /**
   * Helper method to notify sender about message delivery
   */
  private async notifyMessageDelivered(clientMessageId: string, recipientId: number, conversationId: number, senderId: number) {
    const senderSocketId = this.userService.getSocketIdByUser(senderId);
    if (senderSocketId) {
      const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(conversationId, senderId);
      this.server.to(senderSocketId).emit('messageDelivered', {
        clientMessageId,
        userId: recipientId,
        deliveredAt: new Date(),
        conversationId,
        unread,
        lastMessage
      });
    }
  }

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }
    
    client.join(data.conversationId.toString());
    this.logger.log(`User ${userId} joined room ${data.conversationId} (socket: ${client.id})`);
    this.conversationService.joinConversation(data.conversationId, userId);
    client.emit('joinedConversation', { conversationId: data.conversationId });
    
    // When user joins a conversation, mark all unread messages as delivered
    await this.markConversationMessagesAsDelivered(data.conversationId, userId);
    
    client.to(data.conversationId.toString()).emit('userJoinedConversation', { 
      userId, 
      conversationId: data.conversationId 
    });
  }

  /**
   * Mark all undelivered messages in a conversation as delivered when user joins
   */
  private async markConversationMessagesAsDelivered(conversationId: number, userId: number) {
    try {
      const undeliveredMessages = await this.messageService.getUndeliveredMessages(conversationId, userId);
      
      for (const message of undeliveredMessages) {
        if (message.senderId !== userId) { // Don't mark own messages as delivered to self
          await this.messageService.markAsDeliveredByClientId(message.clientMessageId, userId);
          
          // Notify the sender
          await this.notifyMessageDelivered(message.clientMessageId, userId, conversationId, message.senderId);
        }
      }
      
      if (undeliveredMessages.length > 0) {
        this.logger.log(`Marked ${undeliveredMessages.length} messages as delivered for user ${userId} in conversation ${conversationId}`);
      }
    } catch (error) {
      this.logger.error('Error marking conversation messages as delivered:', error);
    }
  }

  @SubscribeMessage('leaveConversation')
  handleLeaveConversation(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    client.leave(data.conversationId.toString());
    this.conversationService.leaveConversation(data.conversationId, userId);
    client.to(data.conversationId.toString()).emit('userLeftConversation', { 
      userId, 
      conversationId: data.conversationId 
    });
  }

  @SubscribeMessage('messageDelivered')
  async handleMessageDelivered(
    @MessageBody() data: { clientMessageId: string, conversationId: number },
    @ConnectedSocket() client: Socket
  ) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;
    this.logger.log(`[messageDelivered] userId=${userId}, clientMessageId=${data.clientMessageId}`);
    
    try {
      // SECURITY: Verify user is a participant in the conversation
      const isParticipant = await this.conversationService.getConversationMembers(data.conversationId);
      if (!isParticipant.includes(userId)) {
        client.emit('error', { message: 'Unauthorized: Not a participant in this conversation' });
        return;
      }
      
      // Mark as delivered in PostgreSQL (with built-in security validation)
      await this.messageService.markAsDeliveredByClientId(data.clientMessageId, userId);
      
      // Get the message to find the message ID
      const message = await this.messageService.findByClientMessageId(data.clientMessageId);
      if (message) {
        // SECURITY: Verify the message belongs to the specified conversation
        if (message.conversationId !== data.conversationId) {
          client.emit('error', { message: 'Message does not belong to this conversation' });
          return;
        }
        
        // Set message as delivered in Redis
        await this.redisRealtimeService.setMessageDelivered(message.id, userId);
        
        // Update conversation activity
        await this.redisRealtimeService.updateConversationActivity(data.conversationId, userId);
        
        const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(data.conversationId, userId);
        
        await this.notifyMessageDelivered(
          data.clientMessageId, 
          userId, 
          data.conversationId, 
          message.senderId
        );
      }
    } catch (error) {
      this.logger.error(`[messageDelivered] Error: ${error.message}`);
      client.emit('error', { message: error.message });
    }
  }

  @SubscribeMessage('messageRead')
  async handleMessageRead(
    @MessageBody() data: { clientMessageId: string, conversationId: number },
    @ConnectedSocket() client: Socket
  ) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;
    this.logger.log(`[messageRead] userId=${userId}, clientMessageId=${data.clientMessageId}`);
    
    try {
      // SECURITY: Verify user is a participant in the conversation
      const isParticipant = await this.conversationService.getConversationMembers(data.conversationId);
      if (!isParticipant.includes(userId)) {
        client.emit('error', { message: 'Unauthorized: Not a participant in this conversation' });
        return;
      }
      
      // Mark as read in PostgreSQL (with built-in security validation)
      const wasUpdated = await this.messageService.markAsReadByClientId(data.clientMessageId, userId);
      if (!wasUpdated) {
        // Already read, do not emit again
        return;
      }
      
      // Get the message to find the message ID
      const message = await this.messageService.findByClientMessageId(data.clientMessageId);
      if (message) {
        // SECURITY: Verify the message belongs to the specified conversation
        if (message.conversationId !== data.conversationId) {
          client.emit('error', { message: 'Message does not belong to this conversation' });
          return;
        }
        
        // Set message as read in Redis
        await this.redisRealtimeService.setMessageRead(message.id, userId);
        
        // Update conversation activity
        await this.redisRealtimeService.updateConversationActivity(data.conversationId, userId);
      }
      
      this.logger.log(`[messageRead] DB updated for clientMessageId=${data.clientMessageId}, userId=${userId}`);
      await this.conversationService.resetUnread(data.conversationId, userId);
      const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(data.conversationId, userId);
      
      this.logger.log(`[messageRead] Emitting messageRead event for clientMessageId=${data.clientMessageId}, userId=${userId}`);
      this.server.to(data.conversationId.toString()).emit('messageRead', {
        clientMessageId: data.clientMessageId,
        userId,
        readAt: new Date(),
        conversationId: data.conversationId,
        unread,
        lastMessage,
      });
    } catch (error) {
      this.logger.error(`[messageRead] Error: ${error.message}`);
      client.emit('error', { message: error.message });
    }
  }

  @SubscribeMessage('startTyping')
  async handleStartTyping(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }

    // Clear any existing typing indicator
    await this.clearTypingIndicator(client.id);
    
    // Set typing status in Redis
    await this.redisRealtimeService.setUserTyping(userId, data.conversationId);

    // Set local timer for auto-stop
    const timer = setTimeout(async () => {
      await this.handleStopTyping({ conversationId: data.conversationId }, client);
    }, 3000);

    this.typingUsers.set(client.id, { userId, conversationId: data.conversationId, timer });

    // Broadcast to all participants in the conversation
    const participants = await this.conversationService.getConversationMembers(data.conversationId);
    for (const participantId of participants) {
      if (participantId !== userId) { // Don't send to the typist
        const socketId = this.userService.getSocketIdByUser(participantId);
        if (socketId) {
          this.server.to(socketId).emit('userStartTyping', {
            userId,
            conversationId: data.conversationId,
            timestamp: new Date()
          });
        }
      }
    }

    await this.broadcastTypingUsers(data.conversationId);
  }

  @SubscribeMessage('stopTyping')
  async handleStopTyping(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;

    // Clear typing indicator from Redis and local state
    await this.clearTypingIndicator(client.id);
    await this.redisRealtimeService.removeUserTyping(userId, data.conversationId);

    // Broadcast to all participants in the conversation
    const participants = await this.conversationService.getConversationMembers(data.conversationId);
    for (const participantId of participants) {
      if (participantId !== userId) { // Don't send to the typist
        const socketId = this.userService.getSocketIdByUser(participantId);
        if (socketId) {
          this.server.to(socketId).emit('userStopTyping', {
            userId,
            conversationId: data.conversationId,
            timestamp: new Date()
          });
        }
      }
    }

    await this.broadcastTypingUsers(data.conversationId);
  }

  @SubscribeMessage('typing')
  handleTyping(@MessageBody() data: { conversationId: number, isTyping: boolean }, @ConnectedSocket() client: Socket) {
    if (data.isTyping) {
      this.handleStartTyping({ conversationId: data.conversationId }, client);
    } else {
      this.handleStopTyping({ conversationId: data.conversationId }, client);
    }
  }

  @SubscribeMessage('batchMessageRead')
  async handleBatchMessageRead(
    @MessageBody() data: { messageIds: number[], conversationId: number },
    @ConnectedSocket() client: Socket
  ) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;
    
    this.logger.log(`[batchMessageRead] userId=${userId}, messageIds=${JSON.stringify(data.messageIds)}`);
    
    for (const messageId of data.messageIds) {
      await this.messageService.markAsReadByClientId(messageId.toString(), userId);
    }
    
    await this.conversationService.resetUnread(data.conversationId, userId);
    const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(data.conversationId, userId);
    
    this.server.to(data.conversationId.toString()).emit('messageRead', {
      messageIds: data.messageIds,
      userId,
      readAt: new Date(),
      conversationId: data.conversationId,
      unread,
      lastMessage,
    });
  }

  @SubscribeMessage('batchMessageDelivered')
  async handleBatchMessageDelivered(
    @MessageBody() data: { messageIds: number[], conversationId: number },
    @ConnectedSocket() client: Socket
  ) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;
    
    this.logger.log(`[batchMessageDelivered] userId=${userId}, messageIds=${JSON.stringify(data.messageIds)}`);
    
    try {
      // SECURITY: Verify user is a participant in the conversation
      const isParticipant = await this.conversationService.getConversationMembers(data.conversationId);
      if (!isParticipant.includes(userId)) {
        client.emit('error', { message: 'Unauthorized: Not a participant in this conversation' });
        return;
      }
      
      for (const messageId of data.messageIds) {
        // Mark as delivered (with built-in security validation)
        await this.messageService.markAsDeliveredByClientId(messageId.toString(), userId);
        
        const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(data.conversationId, userId);
        
        // Get message to find sender
        const message = await this.messageService.findById(messageId);
        if (message) {
          // SECURITY: Verify the message belongs to the specified conversation
          if (message.conversationId !== data.conversationId) {
            this.logger.warn(`[batchMessageDelivered] Message ${messageId} does not belong to conversation ${data.conversationId}`);
            continue;
          }
          
          await this.notifyMessageDelivered(message.clientMessageId, userId, data.conversationId, message.senderId);
        }
      }
    } catch (error) {
      this.logger.error(`[batchMessageDelivered] Error: ${error.message}`);
      client.emit('error', { message: error.message });
    }
  }

  // Helper Methods
  private async clearTypingIndicator(socketId: string) {
    const typingInfo = this.typingUsers.get(socketId);
    if (typingInfo) {
      clearTimeout(typingInfo.timer);
      this.typingUsers.delete(socketId);
      
      // Remove from Redis
      await this.redisRealtimeService.removeUserTyping(typingInfo.userId, typingInfo.conversationId);
      
      // Also remove from local service for backward compatibility
      this.conversationService.removeTypingUser(typingInfo.conversationId, typingInfo.userId);
    }
  }

  private async broadcastTypingUsers(conversationId: number) {
    // Get typing users from Redis (faster and more reliable)
    const typingUsersArray = await this.redisRealtimeService.getTypingUsers(conversationId);
    
    this.server.to(conversationId.toString()).emit('conversationTypingUsers', {
      conversationId,
      typingUsers: typingUsersArray,
      timestamp: new Date()
    });
  }

  private notifyUserStatusChange(userId: number, status: 'online' | 'offline', timestamp: Date | null) {
    this.logger.log(`User status changed: userId=${userId}, status=${status}`);
    this.server.emit('userStatusChanged', { userId, status, timestamp });
  }

  /**
   * Enhanced method to deliver undelivered messages when user comes online
   */
  private async deliverUndeliveredMessagesForUser(userId: number, client: Socket) {
    try {
      const conversations = await this.conversationService.getUserConversations(userId);
      let totalDelivered = 0;
      
      for (const conv of conversations) {
        const undeliveredMessages = await this.messageService.getUndeliveredMessages(conv.id, userId);
        
        for (const msg of undeliveredMessages) {
          // Skip own messages
          if (msg.senderId === userId) continue;
          
          // Mark as delivered in DB
          await this.messageService.markAsDeliveredByClientId(msg.clientMessageId, userId);
          
          // Notify the sender about delivery
          await this.notifyMessageDelivered(msg.clientMessageId, userId, conv.id, msg.senderId);
          
          // Send the message to this user
          const { unread } = await this.conversationService.getUnreadAndLastMessage(conv.id, userId);
          const fullMessage = await this.messageService.findByClientMessageId(msg.clientMessageId);
          const readStatus = await this.prisma.messageReadStatus.findMany({ where: { messageId: fullMessage.id } });
          client.emit('newMessage', {
            ...msg,
            conversationId: conv.id,
            unread,
            deliveryStatus: normalizeDeliveryStatus(readStatus),
          });
          
          totalDelivered++;
        }
      }
      
      if (totalDelivered > 0) {
        this.logger.log(`Delivered ${totalDelivered} undelivered messages to user ${userId}`);
      }
    } catch (error) {
      this.logger.error('Error delivering undelivered messages:', error);
    }
  }

  // Admin/Debug methods
  getOnlineUsers(): number[] {
    return this.userService.getOnlineUsers();
  }

  async getConversationMembers(conversationId: number): Promise<number[]> {
    return await this.conversationService.getConversationMembers(conversationId);
  }

  getTypingUsers(conversationId: number): number[] {
    return this.conversationService.getTypingUsers(conversationId);
  }

  forceStopTyping(userId: number, conversationId: number) {
    const socketId = this.userService.getSocketIdByUser(userId);
    if (socketId) {
      this.clearTypingIndicator(socketId);
      this.broadcastTypingUsers(conversationId);
    }
  }
}