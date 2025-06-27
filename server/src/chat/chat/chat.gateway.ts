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
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(@MessageBody() messageData: MessageData, @ConnectedSocket() client: Socket) {
    const authenticatedUserId = this.userService.getUserIdBySocket(client.id);
    if (authenticatedUserId !== messageData.senderId) {
      client.emit('error', { message: 'Unauthorized: Cannot send message as another user' });
      return;
    }
    try {
      // TODO: Verify user is member of conversation
      // const isMember = await this.conversationService.isUserMember(messageData.conversationId, authenticatedUserId);
      // if (!isMember) {
      //   client.emit('error', { message: 'Not a member of this conversation' });
      //   return;
      // }
      const savedMessage = await this.messageService.createMessage(messageData);
      this.clearTypingIndicator(client.id);
      this.server.to(messageData.conversationId.toString()).emit('newMessage', savedMessage);
      client.emit('newMessage', savedMessage);
      client.emit('messageSent', { messageId: savedMessage.id, status: 'sent' });
      this.updateMessageDeliveryStatus(savedMessage.id, messageData.conversationId, messageData.senderId);
      this.broadcastTypingUsers(messageData.conversationId);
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
    this.logger.log(`[SOCKET] [messageRead] DB updated for userId=${userId}, messageId=${data.messageId}`);
    this.server.to(data.conversationId.toString()).emit('messageRead', {
      messageId: data.messageId,
      userId,
      readAt: new Date()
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
      this.server.to(data.conversationId.toString()).emit('messageRead', {
        messageId,
        userId,
        readAt: new Date()
      });
    }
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
}