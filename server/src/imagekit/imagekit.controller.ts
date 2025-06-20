import { Controller, Post, Get, Delete, Param, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageKitService } from './imagekit.service';
import { ApiTags, ApiOperation, ApiConsumes } from '@nestjs/swagger';

@ApiTags('ImageKit')
@Controller('imagekit')
export class ImageKitController {
  constructor(private readonly imageKitService: ImageKitService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload an image to ImageKit' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    const result = await this.imageKitService.uploadImage(file.path, file.originalname);
    return result;
  }

  @Get('image/:fileId')
  @ApiOperation({ summary: 'Get image URL from ImageKit' })
  getImage(@Param('fileId') fileId: string) {
    const url = this.imageKitService.getImageUrl(fileId);
    return { url };
  }

  @Delete('image/:fileId')
  @ApiOperation({ summary: 'Delete image from ImageKit' })
  async deleteImage(@Param('fileId') fileId: string) {
    const result = await this.imageKitService.deleteImage(fileId);
    return result;
  }
} 