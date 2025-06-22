import { Injectable } from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';
import sharp from 'sharp';
import fs from 'fs';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

@Injectable()
export class CloudinaryService {
  async uploadImage(file: Express.Multer.File, options: any = {}): Promise<UploadApiResponse> {
    // Resize/compress image before upload
    const buffer = await sharp(file.buffer).resize({ width: 1024 }).jpeg({ quality: 80 }).toBuffer();
    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(options, (error: UploadApiErrorResponse, result: UploadApiResponse) => {
        if (error) return reject(error);
        resolve(result);
      }).end(buffer);
    });
  }

  getImageUrl(publicId: string, options: any = {}): string {
    return cloudinary.url(publicId, options);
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