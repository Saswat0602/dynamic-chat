import { Controller, Post, Get, Delete, Param, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageKitService } from './imagekit.service';

@Controller('imagekit')
export class ImageKitController {
  constructor(private readonly imageKitService: ImageKitService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    const result = await this.imageKitService.uploadImage(file.path, file.originalname);
    return result;
  }

  @Get('image/:fileId')
  getImage(@Param('fileId') fileId: string) {
    const url = this.imageKitService.getImageUrl(fileId);
    return { url };
  }

  @Delete('image/:fileId')
  async deleteImage(@Param('fileId') fileId: string) {
    const result = await this.imageKitService.deleteImage(fileId);
    return result;
  }
} 