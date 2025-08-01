import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { NotificationModule } from './notification/notification.module';
import { ChatModule } from './chat/chat.module';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { ImageKitModule } from './imagekit/imagekit.module';
import { ContactsModule } from './contacts/contacts.module';

@Module({
  imports: [
    AuthModule,
    UserModule,
    NotificationModule,
    ChatModule,
    CloudinaryModule,
    ImageKitModule,
    ContactsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
  ],
})
export class AppModule {}
