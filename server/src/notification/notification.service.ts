import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../utils/prisma.service';
import * as admin from 'firebase-admin';
import * as path from 'path';

@Injectable()
export class NotificationService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  onModuleInit() {
    // Initialize Firebase Admin
    const serviceAccount = require('../../src/firebase/giggle-1b0b0-firebase-adminsdk-fbsvc-3cf854c29c.json');
    
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
  }

  async sendNotification(userId: number, title: string, body: string, data?: any) {
    try {
      // Get user's FCM token
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { fcmToken: true },
      });

      if (!user?.fcmToken) {
        throw new Error('User FCM token not found');
      }

      const message = {
        notification: {
          title,
          body,
        },
        data: data || {},
        token: user.fcmToken,
      };

      const response = await admin.messaging().send(message);
      return response;
    } catch (error) {
      console.error('Error sending notification:', error);
      throw error;
    }
  }

  async sendNotificationToMultipleUsers(userIds: number[], title: string, body: string, data?: any) {
    try {
      // Get FCM tokens for all users
      const users = await this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { fcmToken: true },
      });

      const tokens = users
        .map(user => user.fcmToken)
        .filter(token => token !== null);

      if (tokens.length === 0) {
        throw new Error('No valid FCM tokens found');
      }

      const message = {
        notification: {
          title,
          body,
        },
        data: data || {},
        tokens,
      };

      // Use type assertion to fix the TypeScript error
      const messaging = admin.messaging() as any;
      const response = await messaging.sendMulticast(message);
      return response;
    } catch (error) {
      console.error('Error sending notifications:', error);
      throw error;
    }
  }
} 