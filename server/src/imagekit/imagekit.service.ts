import { Injectable } from '@nestjs/common';
import ImageKit from 'imagekit';
import sharp from 'sharp';

@Injectable()
export class ImageKitService {
  private imagekit = new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
  });

  async uploadImage(file: Express.Multer.File, fileName: string, options: any = {}): Promise<any> {
    // Resize/compress image before upload
    const buffer = await sharp(file.buffer).resize({ width: 1024 }).jpeg({ quality: 80 }).toBuffer();
    // Upload to ImageKit
    return this.imagekit.upload({
      file: buffer,
      fileName,
      ...options,
    });
  }

  getImageUrl(fileId: string): string {
    return `${process.env.IMAGEKIT_URL_ENDPOINT}/files/${fileId}`;
  }

  async deleteImage(fileId: string): Promise<any> {
    return this.imagekit.deleteFile(fileId);
  }
} 