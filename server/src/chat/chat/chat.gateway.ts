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

interface MessageData {
  conversationId: number;
  senderId: number;
  content: string;
  messageType?: 'text' | 'image' | 'file';
  replyToId?: number;
}



@WebSocketGateway({ 
  cors: true,
  namespace: '/chat'
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('ChatGateway');
  private typingUsers: Map<string, { userId: number; conversationId: number; timer: NodeJS.Timeout }> = new Map(); // socketId -> typing info

  constructor(
    private jwtService: JwtService,
    private userService: UserService,
    private conversationService: ConversationService,
    private messageService: MessageService,
    private prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];
      if (!token) {
        client.disconnect();
        return;
      }
      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub || payload.userId;
      this.userService.addOnlineUser(userId, client.id);
      await this.userService.setUserOnline(userId);
      this.notifyUserStatusChange(userId, 'online', null);
      const onlineUsers = await this.userService.getOnlineUsersWithLastSeen();
      client.emit('onlineUsers', { users: onlineUsers });
      this.logger.log(`User ${userId} connected with socket ${client.id}`);
      client.emit('connected', { message: 'Successfully connected to chat server' });
      // DELIVER UNDELIVERED MESSAGES
      await this.deliverUndeliveredMessagesForUser(userId, client);
    } catch (error) {
      this.logger.error('Authentication failed:', error);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (userId) {
      this.clearTypingIndicator(client.id);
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
    console.log(`Authenticated user ID: ${authenticatedUserId}, Data user ID: ${data.userId}`);
    if (authenticatedUserId !== data.userId) {
      client.emit('error', { message: 'Unauthorized action' });
      return;
    }
    this.userService.addOnlineUser(data.userId, client.id);
    this.notifyUserStatusChange(data.userId, 'online', null);
    const onlineUserIds = this.userService.getOnlineUsers();
    client.emit('onlineUsers', { users: onlineUserIds });
    // DELIVER UNDELIVERED MESSAGES (robustness)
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
      this.clearTypingIndicator(client.id);
      // Increment unread for all recipients
      await this.conversationService.incrementUnread(messageData.conversationId, messageData.senderId);
      // Fetch all participants and their unread counts
      const participants = await this.conversationService.getConversationMembers(messageData.conversationId);
      for (const participantId of participants) {
        const { unread } = await this.conversationService.getUnreadAndLastMessage(messageData.conversationId, participantId);
        const socketId = this.userService.getSocketIdByUser(participantId);
        if (socketId) {
          this.server.to(socketId).emit('newMessage', {
            ...savedMessage,
            conversationId: messageData.conversationId,
            unread,
          });
        }
      }
      client.emit('messageSent', { messageId: savedMessage.id, status: 'sent' });
      this.updateMessageDeliveryStatus(savedMessage.id, messageData.conversationId, messageData.senderId);
      this.broadcastTypingUsers(messageData.conversationId);
      // Mark as delivered for all online participants except sender
      for (const participantId of participants) {
        if (participantId !== messageData.senderId && this.userService.isUserOnline(participantId)) {
          await this.messageService.markAsDelivered(savedMessage.id, participantId);
          // Emit to the sender so their UI updates to double tick
          const senderSocketId = this.userService.getSocketIdByUser(messageData.senderId);
          if (senderSocketId) {
            const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(messageData.conversationId, messageData.senderId);
            this.server.to(senderSocketId).emit('messageDelivered', {
              messageId: savedMessage.id,
              userId: participantId,
              deliveredAt: new Date(),
              conversationId: messageData.conversationId,
              unread,
              lastMessage,
            });
          }
          // Optionally, emit to the recipient as well
          const recipientSocketId = this.userService.getSocketIdByUser(participantId);
          if (recipientSocketId) {
            const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(messageData.conversationId, participantId);
            this.server.to(recipientSocketId).emit('messageDelivered', {
              messageId: savedMessage.id,
              userId: participantId,
              deliveredAt: new Date(),
              conversationId: messageData.conversationId,
              unread,
              lastMessage,
            });
          }
        }
      }
    } catch (error) {
      this.logger.error('Error sending message:', error);
      client.emit('error', { message: 'Failed to send message' });
    }
  }

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }
    // TODO: Verify user is member of conversation
    client.join(data.conversationId.toString());
    this.conversationService.joinConversation(data.conversationId, userId);
    client.emit('joinedConversation', { conversationId: data.conversationId });
    client.to(data.conversationId.toString()).emit('userJoinedConversation', { userId, conversationId: data.conversationId });
  }

  @SubscribeMessage('leaveConversation')
  handleLeaveConversation(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    client.leave(data.conversationId.toString());
    this.conversationService.leaveConversation(data.conversationId, userId);
    client.to(data.conversationId.toString()).emit('userLeftConversation', { userId, conversationId: data.conversationId });
  }

  @SubscribeMessage('messageDelivered')
  async handleMessageDelivered(@MessageBody() data: { messageId: number, conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;
    this.logger.log(`[SOCKET] [messageDelivered] userId=${userId}, messageId=${data.messageId}, conversationId=${data.conversationId}`);
    await this.messageService.markAsDelivered(data.messageId, userId);
    this.logger.log(`[SOCKET] [messageDelivered] DB updated for userId=${userId}, messageId=${data.messageId}`);
    this.server.to(data.conversationId.toString()).emit('messageDelivered', {
      messageId: data.messageId,
      userId,
      deliveredAt: new Date()
    });
  }

  @SubscribeMessage('messageRead')
  async handleMessageRead(@MessageBody() data: { messageId: number, conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;
    this.logger.log(`[SOCKET] [messageRead] userId=${userId}, messageId=${data.messageId}, conversationId=${data.conversationId}`);
    await this.messageService.markAsRead(data.messageId, userId);
    // Reset unread for this user in this conversation
    await this.conversationService.resetUnread(data.conversationId, userId);
    // Fetch new unread and lastMessage
    const { unread, lastMessage } = await this.conversationService.getUnreadAndLastMessage(data.conversationId, userId);
    this.logger.log(`[SOCKET] [messageRead] DB updated for userId=${userId}, messageId=${data.messageId}`);
    this.server.to(data.conversationId.toString()).emit('messageRead', {
      messageId: data.messageId,
      userId,
      readAt: new Date(),
      conversationId: data.conversationId,
      unread,
      lastMessage,
    });
  }

  @SubscribeMessage('startTyping')
  handleStartTyping(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }
    this.clearTypingIndicator(client.id);
    this.conversationService.addTypingUser(data.conversationId, userId);
    const timer = setTimeout(() => {
      this.handleStopTyping({ conversationId: data.conversationId }, client);
    }, 3000);
    this.typingUsers.set(client.id, { userId, conversationId: data.conversationId, timer });
    client.to(data.conversationId.toString()).emit('userStartTyping', {
      userId,
      conversationId: data.conversationId,
      timestamp: new Date()
    });
    this.broadcastTypingUsers(data.conversationId);
  }

  @SubscribeMessage('stopTyping')
  handleStopTyping(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userService.getUserIdBySocket(client.id);
    if (!userId) return;
    this.clearTypingIndicator(client.id);
    client.to(data.conversationId.toString()).emit('userStopTyping', {
      userId,
      conversationId: data.conversationId,
      timestamp: new Date()
    });
    this.broadcastTypingUsers(data.conversationId);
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
    this.logger.log(`[SOCKET] [batchMessageRead] userId=${userId}, messageIds=${JSON.stringify(data.messageIds)}, conversationId=${data.conversationId}`);
    for (const messageId of data.messageIds) {
      await this.messageService.markAsRead(messageId, userId);
      this.logger.log(`[SOCKET] [batchMessageRead] DB updated for userId=${userId}, messageId=${messageId}`);
    }
    // Reset unread for this user in this conversation
    await this.conversationService.resetUnread(data.conversationId, userId);
    // Fetch new unread and lastMessage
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
    this.logger.log(`[SOCKET] [batchMessageDelivered] userId=${userId}, messageIds=${JSON.stringify(data.messageIds)}, conversationId=${data.conversationId}`);
    for (const messageId of data.messageIds) {
      await this.messageService.markAsDelivered(messageId, userId);
      this.logger.log(`[SOCKET] [batchMessageDelivered] DB updated for userId=${userId}, messageId=${messageId}`);
      this.server.to(data.conversationId.toString()).emit('messageDelivered', {
        messageId,
        userId,
        deliveredAt: new Date()
      });
    }
  }

  // Helper Methods
  private clearTypingIndicator(socketId: string) {
    const typingInfo = this.typingUsers.get(socketId);
    if (typingInfo) {
      clearTimeout(typingInfo.timer);
      this.typingUsers.delete(socketId);
      this.conversationService.removeTypingUser(typingInfo.conversationId, typingInfo.userId);
    }
  }

  private broadcastTypingUsers(conversationId: number) {
    const typingUsersArray = this.conversationService.getTypingUsers(conversationId);
    this.server.to(conversationId.toString()).emit('conversationTypingUsers', {
      conversationId,
      typingUsers: typingUsersArray,
      timestamp: new Date()
    });
  }

  private notifyUserStatusChange(userId: number, status: 'online' | 'offline', timestamp: Date | null) {
    console.log(`[SOCKET] User status changed: userId=${userId}, status=${status}, timestamp=${timestamp}`);
    this.server.emit('userStatusChanged', { userId, status, timestamp });
  }

  private updateMessageDeliveryStatus(messageId: number, conversationId: number, senderId: number, retryCount = 0) {
    if (!this.server.sockets || !this.server.sockets.adapter) {
      if (retryCount < 5) {
        setTimeout(() => {
          this.updateMessageDeliveryStatus(messageId, conversationId, senderId, retryCount + 1);
        }, 100);
      } else {
        this.logger.error('server.sockets.adapter is undefined in updateMessageDeliveryStatus after retries');
      }
      return;
    }
    if (!this.server.sockets.adapter.rooms) {
      this.logger.error('server.sockets.adapter.rooms is undefined in updateMessageDeliveryStatus');
      return;
    }
    const conversationRoom = this.server.sockets.adapter.rooms.get(conversationId.toString());
    if (conversationRoom) {
      const deliveredToUsers = [];
      for (const socketId of conversationRoom) {
        const userId = this.userService.getUserIdBySocket(socketId);
        if (userId && userId !== senderId) {
          deliveredToUsers.push(userId);
        }
      }
      if (deliveredToUsers.length > 0) {
        this.messageService.markAsDeliveredToUsers(messageId, deliveredToUsers);
        const senderSocketId = this.userService.getSocketIdByUser(senderId);
        if (senderSocketId) {
          this.server.to(senderSocketId).emit('messageDelivered', {
            messageId,
            deliveredToUsers,
            deliveredAt: new Date()
          });
        }
      }
    }
  }

  // Admin/Debug methods
  getOnlineUsers(): number[] {
    return this.userService.getOnlineUsers();
  }

  getConversationMembers(conversationId: number): number[] {
    return this.conversationService.getConversationMembers(conversationId);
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

  private async deliverUndeliveredMessagesForUser(userId: number, client: Socket) {
    // Get all conversations for this user
    const conversations = await this.conversationService.getUserConversations(userId);
    for (const conv of conversations) {
      // Get all messages in this conversation not delivered to this user
      const undeliveredMessages = await this.messageService.getUndeliveredMessages(conv.id, userId);
      for (const msg of undeliveredMessages) {
        // Mark as delivered in DB
        await this.messageService.markAsDelivered(msg.id, userId);
        // Emit to the sender (so they see the double tick)
        const senderSocketId = this.userService.getSocketIdByUser(msg.senderId);
        if (senderSocketId) {
          this.server.to(senderSocketId).emit('messageDelivered', {
            messageId: msg.id,
            userId,
            deliveredAt: new Date()
          });
        }
        // Optionally, emit to this user as well (for consistency)
        client.emit('messageDelivered', {
          messageId: msg.id,
          userId,
          deliveredAt: new Date()
        });
      }
    }
  }
}