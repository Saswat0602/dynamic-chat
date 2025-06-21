import { Controller, Post, Get, Delete, Param, UploadedFile, UseInterceptors, Body } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CloudinaryService } from './cloudinary.service';

@Controller('cloudinary')
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) { }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    // file.path is available if using disk storage, otherwise use buffer
    console.log(file, "file in uploadImage");
    const result = await this.cloudinaryService.uploadImage(file.path);
    return result;
  }

  @Get('image/:publicId')
  getImage(@Param('publicId') publicId: string) {
    const url = this.cloudinaryService.getImageUrl(publicId);
    return { url };
  }

  @Delete('image/:publicId')
  async deleteImage(@Param('publicId') publicId: string) {
    const result = await this.cloudinaryService.deleteImage(publicId);
    return result;
  }
} 