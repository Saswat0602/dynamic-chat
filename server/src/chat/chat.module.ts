import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ChatGateway } from './chat/chat.gateway';
import { UserService } from './services/user.service';
import { ConversationService } from './services/conversation.service';
import { MessageService } from './services/message.service';
import { ConversationController } from './conversation.controller';
import { PrismaModule } from '../utils/prisma.module';
import { GroupService } from './services/group.service';

@Module({
  imports: [JwtModule.register({}), PrismaModule],
  controllers: [ConversationController],
  providers: [ChatGateway, UserService, ConversationService, MessageService, GroupService],
  exports: [ConversationService],
})
export class ChatModule {}
