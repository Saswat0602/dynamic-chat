import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ImageKitService } from './imagekit.service';
import { ImageKitController } from './imagekit.controller';

@Module({
  imports: [ConfigModule],
  providers: [ImageKitService],
  controllers: [ImageKitController],
  exports: [ImageKitService],
})
export class ImageKitModule {} 