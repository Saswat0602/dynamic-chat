import { Injectable, BadRequestException } from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
import sharp from 'sharp';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

@Injectable()
export class CloudinaryService {
  private allowedFormats = ['jpg', 'jpeg', 'png', 'webp'];
  private defaultFolder = 'giigle';

  async uploadImage(
    file: Express.Multer.File
  ): Promise<UploadApiResponse> {
    const extension = file.mimetype.split('/').pop();
    if (!this.allowedFormats.includes(extension)) {
      throw new BadRequestException(`Invalid file format: ${extension}. Allowed formats: ${this.allowedFormats.join(', ')}`);
    }

    const buffer = await sharp(file.buffer)
      .resize({ width: 1024 })
      .jpeg({ quality: 80 })
      .toBuffer();

    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          resource_type: 'image',
          folder: this.defaultFolder,
          allowed_formats: this.allowedFormats,
        },
        (error: UploadApiErrorResponse, result: UploadApiResponse) => {
          if (error) return reject(error);
          resolve(result);
        }
      ).end(buffer);
    });
  }

  getImageUrl(publicId: string, options: any = {}): string {
    return cloudinary.url(publicId, {
      secure: true,
      ...options,
    });
  }

  async deleteImage(publicId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.destroy(publicId, (error, result) => {
        if (error) return reject(error);
        resolve(result);
      });
    });
  }
}
