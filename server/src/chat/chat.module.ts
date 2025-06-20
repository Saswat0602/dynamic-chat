import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ChatGateway } from './chat/chat.gateway';
import { UserService } from './services/user.service';
import { ConversationService } from './services/conversation.service';
import { MessageService } from './services/message.service';

@Module({
  imports: [JwtModule.register({})],
  providers: [ChatGateway, UserService, ConversationService, MessageService],
})
export class ChatModule {}
