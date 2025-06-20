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
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

interface OnlineUser {
  userId: number;
  socketId: string;
  joinedAt: Date;
}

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
  private onlineUsers: Map<number, OnlineUser> = new Map(); // userId -> user info
  private userSockets: Map<string, number> = new Map(); // socketId -> userId
  private conversationMembers: Map<number, Set<number>> = new Map(); // conversationId -> Set of userIds
  private typingUsers: Map<string, { userId: number; conversationId: number; timer: NodeJS.Timeout }> = new Map(); // socketId -> typing info
  private conversationTyping: Map<number, Set<number>> = new Map(); // conversationId -> Set of typing userIds

  
  constructor(
    private jwtService: JwtService,
    // private messageService: MessageService, // Inject your message service
    // private conversationService: ConversationService, // For getting conversation members
  ) {}

  async handleConnection(client: Socket) {
    try {
      // Extract and verify JWT token
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];
      
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub || payload.userId;

      // Store user mapping
      this.userSockets.set(client.id, userId);
      
      this.logger.log(`User ${userId} connected with socket ${client.id}`);
      client.emit('connected', { message: 'Successfully connected to chat server' });
      
    } catch (error) {
      this.logger.error('Authentication failed:', error);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = this.userSockets.get(client.id);
    
    if (userId) {
      // Clear any typing indicators for this user
      this.clearTypingIndicator(client.id);
      
      // Remove from online users
      this.onlineUsers.delete(userId);
      this.userSockets.delete(client.id);
      
      // Notify relevant users that this user went offline
      this.notifyUserStatusChange(userId, 'offline');
      
      this.logger.log(`User ${userId} disconnected (socket: ${client.id})`);
    }
  }

  @SubscribeMessage('userOnline')
  async handleUserOnline(@MessageBody() data: { userId: number }, @ConnectedSocket() client: Socket) {
    const authenticatedUserId = this.userSockets.get(client.id);
    
    // Verify user can only mark themselves as online
    if (authenticatedUserId !== data.userId) {
      client.emit('error', { message: 'Unauthorized action' });
      return;
    }

    const userInfo: OnlineUser = {
      userId: data.userId,
      socketId: client.id,
      joinedAt: new Date()
    };

    this.onlineUsers.set(data.userId, userInfo);
    
    // Notify relevant users that this user came online
    this.notifyUserStatusChange(data.userId, 'online');
    
    // Send current online users to the newly connected user
    const onlineUserIds = Array.from(this.onlineUsers.keys());
    client.emit('onlineUsers', { users: onlineUserIds });
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(@MessageBody() messageData: MessageData, @ConnectedSocket() client: Socket) {
    const authenticatedUserId = this.userSockets.get(client.id);
    
    // Verify sender authentication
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

      // TODO: Save message to database
      // const savedMessage = await this.messageService.create({
      //   ...messageData,
      //   timestamp: new Date(),
      //   status: 'sent'
      // });

      // For now, simulate saved message
      const savedMessage = {
        id: Date.now(), // In real app, this would be from DB
        ...messageData,
        timestamp: new Date(),
        status: 'sent'
      };

      // Clear typing indicator when message is sent
      this.clearTypingIndicator(client.id);
      
      // Send to all conversation members except sender
      client.to(messageData.conversationId.toString()).emit('newMessage', savedMessage);
      
      // Confirm to sender
      client.emit('messageSent', { messageId: savedMessage.id, status: 'sent' });

      // Update delivery status for online users in conversation
      this.updateMessageDeliveryStatus(savedMessage.id, messageData.conversationId, messageData.senderId);
      
      // Broadcast updated typing users (to remove this user from typing list)
      this.broadcastTypingUsers(messageData.conversationId);

    } catch (error) {
      this.logger.error('Error sending message:', error);
      client.emit('error', { message: 'Failed to send message' });
    }
  }

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userSockets.get(client.id);
    
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }

    // TODO: Verify user is member of conversation
    // const isMember = await this.conversationService.isUserMember(data.conversationId, userId);
    // if (!isMember) {
    //   client.emit('error', { message: 'Not authorized to join this conversation' });
    //   return;
    // }

    // Join the room
    client.join(data.conversationId.toString());
    
    // Track conversation membership
    if (!this.conversationMembers.has(data.conversationId)) {
      this.conversationMembers.set(data.conversationId, new Set());
    }
    this.conversationMembers.get(data.conversationId).add(userId);

    client.emit('joinedConversation', { conversationId: data.conversationId });
    
    // Notify others in conversation that user joined
    client.to(data.conversationId.toString()).emit('userJoinedConversation', { 
      userId, 
      conversationId: data.conversationId 
    });
  }

  @SubscribeMessage('leaveConversation')
  handleLeaveConversation(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userSockets.get(client.id);
    
    client.leave(data.conversationId.toString());
    
    // Remove from conversation members tracking
    const members = this.conversationMembers.get(data.conversationId);
    if (members) {
      members.delete(userId);
      if (members.size === 0) {
        this.conversationMembers.delete(data.conversationId);
      }
    }

    // Notify others in conversation
    client.to(data.conversationId.toString()).emit('userLeftConversation', { 
      userId, 
      conversationId: data.conversationId 
    });
  }

  @SubscribeMessage('messageDelivered')
  async handleMessageDelivered(@MessageBody() data: { messageId: number, conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userSockets.get(client.id);
    
    if (!userId) return;

    // TODO: Update delivery status in database
    // await this.messageService.markAsDelivered(data.messageId, userId);

    // Notify sender and other conversation members
    this.server.to(data.conversationId.toString()).emit('messageDelivered', {
      messageId: data.messageId,
      userId,
      deliveredAt: new Date()
    });
  }

  @SubscribeMessage('messageRead')
  async handleMessageRead(@MessageBody() data: { messageId: number, conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userSockets.get(client.id);
    
    if (!userId) return;

    // TODO: Update read status in database
    // await this.messageService.markAsRead(data.messageId, userId);

    // Notify sender and other conversation members
    this.server.to(data.conversationId.toString()).emit('messageRead', {
      messageId: data.messageId,
      userId,
      readAt: new Date()
    });
  }

  @SubscribeMessage('startTyping')
  handleStartTyping(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userSockets.get(client.id);
    
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }

    // Clear any existing typing timer for this user
    this.clearTypingIndicator(client.id);

    // Add user to typing users for this conversation
    if (!this.conversationTyping.has(data.conversationId)) {
      this.conversationTyping.set(data.conversationId, new Set());
    }
    this.conversationTyping.get(data.conversationId).add(userId);

    // Set a timer to automatically stop typing after 3 seconds
    const timer = setTimeout(() => {
      this.handleStopTyping({ conversationId: data.conversationId }, client);
    }, 3000); // Auto-stop after 3 seconds

    this.typingUsers.set(client.id, {
      userId,
      conversationId: data.conversationId,
      timer
    });

    // Notify others in the conversation (except the typer)
    client.to(data.conversationId.toString()).emit('userStartTyping', {
      userId,
      conversationId: data.conversationId,
      timestamp: new Date()
    });

    // Send updated typing users list to all conversation members
    this.broadcastTypingUsers(data.conversationId);
  }

  @SubscribeMessage('stopTyping')
  handleStopTyping(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    const userId = this.userSockets.get(client.id);
    
    if (!userId) return;

    this.clearTypingIndicator(client.id);

    // Notify others in the conversation
    client.to(data.conversationId.toString()).emit('userStopTyping', {
      userId,
      conversationId: data.conversationId,
      timestamp: new Date()
    });

    // Send updated typing users list to all conversation members
    this.broadcastTypingUsers(data.conversationId);
  }

  @SubscribeMessage('typing')
  handleTyping(@MessageBody() data: { conversationId: number, isTyping: boolean }, @ConnectedSocket() client: Socket) {
    // This is a legacy method that handles both start and stop
    if (data.isTyping) {
      this.handleStartTyping({ conversationId: data.conversationId }, client);
    } else {
      this.handleStopTyping({ conversationId: data.conversationId }, client);
    }
  }

  // Helper Methods
  private clearTypingIndicator(socketId: string) {
    const typingInfo = this.typingUsers.get(socketId);
    
    if (typingInfo) {
      // Clear the timer
      clearTimeout(typingInfo.timer);
      
      // Remove from typing users
      this.typingUsers.delete(socketId);
      
      // Remove from conversation typing list
      const conversationTypers = this.conversationTyping.get(typingInfo.conversationId);
      if (conversationTypers) {
        conversationTypers.delete(typingInfo.userId);
        if (conversationTypers.size === 0) {
          this.conversationTyping.delete(typingInfo.conversationId);
        }
      }
    }
  }

  private broadcastTypingUsers(conversationId: number) {
    const typingUserIds = this.conversationTyping.get(conversationId);
    const typingUsersArray = typingUserIds ? Array.from(typingUserIds) : [];
    
    // Send to all members of the conversation
    this.server.to(conversationId.toString()).emit('conversationTypingUsers', {
      conversationId,
      typingUsers: typingUsersArray,
      timestamp: new Date()
    });
  }

  private notifyUserStatusChange(userId: number, status: 'online' | 'offline') {
    // Notify users who share conversations with this user
    // In a real app, you'd query the database for shared conversations
    this.server.emit('userStatusChanged', { userId, status, timestamp: new Date() });
  }

  private updateMessageDeliveryStatus(messageId: number, conversationId: number, senderId: number) {
    const conversationRoom = this.server.sockets.adapter.rooms.get(conversationId.toString());
    
    if (conversationRoom) {
      const deliveredToUsers = [];
      
      for (const socketId of conversationRoom) {
        const userId = this.userSockets.get(socketId);
        if (userId && userId !== senderId) {
          deliveredToUsers.push(userId);
        }
      }

      if (deliveredToUsers.length > 0) {
        // TODO: Update delivery status in database
        // this.messageService.markAsDeliveredToUsers(messageId, deliveredToUsers);
        
        // Notify sender about deliveries
        const senderUser = Array.from(this.onlineUsers.values()).find(user => user.userId === senderId);
        if (senderUser) {
          this.server.to(senderUser.socketId).emit('messageDelivered', {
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
    return Array.from(this.onlineUsers.keys());
  }

  getConversationMembers(conversationId: number): number[] {
    const members = this.conversationMembers.get(conversationId);
    return members ? Array.from(members) : [];
  }

  // Get currently typing users in a conversation
  getTypingUsers(conversationId: number): number[] {
    const typingUsers = this.conversationTyping.get(conversationId);
    return typingUsers ? Array.from(typingUsers) : [];
  }

  // Force stop typing for a user (admin method)
  forceStopTyping(userId: number, conversationId: number) {
    // Find socket by userId
    const userInfo = this.onlineUsers.get(userId);
    if (userInfo) {
      this.clearTypingIndicator(userInfo.socketId);
      this.broadcastTypingUsers(conversationId);
    }
  }
}