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

@WebSocketGateway({ cors: true })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('ChatGateway');
  private onlineUsers: Map<number, string> = new Map(); // userId -> socketId

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    // Remove user from onlineUsers
    for (const [userId, socketId] of this.onlineUsers.entries()) {
      if (socketId === client.id) {
        this.onlineUsers.delete(userId);
        this.server.emit('userOffline', { userId });
        break;
      }
    }
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('userOnline')
  handleUserOnline(@MessageBody() data: { userId: number }, @ConnectedSocket() client: Socket) {
    this.onlineUsers.set(data.userId, client.id);
    this.server.emit('userOnline', { userId: data.userId });
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(@MessageBody() data: any, @ConnectedSocket() client: Socket) {
    // data: { conversationId, senderId, content, ... }
    // Save message to DB (should be implemented in service)
    // Emit to all participants
    this.server.to(data.conversationId.toString()).emit('messageSent', data);
  }

  @SubscribeMessage('joinConversation')
  handleJoinConversation(@MessageBody() data: { conversationId: number }, @ConnectedSocket() client: Socket) {
    client.join(data.conversationId.toString());
  }

  @SubscribeMessage('messageDelivered')
  handleMessageDelivered(@MessageBody() data: { messageId: number, userId: number }) {
    this.server.emit('messageDelivered', data);
  }

  @SubscribeMessage('messageRead')
  handleMessageRead(@MessageBody() data: { messageId: number, userId: number }) {
    this.server.emit('messageRead', data);
  }
}
