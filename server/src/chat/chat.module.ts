import { Module } from '@nestjs/common';
import { ChatGateway } from './chat/chat.gateway';
import { UserService } from './services/user.service';
import { ConversationService } from './services/conversation.service';
import { MessageService } from './services/message.service';
import { ConversationController } from './conversation.controller';
import { PrismaModule } from '../utils/prisma.module';
import { GroupService } from './services/group.service';
import { AuthModule } from '../auth/auth.module';
import { NotificationService } from '../notification/notification.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [ConversationController],
  providers: [ChatGateway, UserService, ConversationService, MessageService, GroupService, NotificationService],
  exports: [ConversationService],
})
export class ChatModule {}
