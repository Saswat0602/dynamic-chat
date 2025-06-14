import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../utils/prisma.service';
import * as admin from 'firebase-admin';
import * as path from 'path';

@Injectable()
export class NotificationService implements OnModuleInit {
  constructor(private prisma: PrismaService) { }

  onModuleInit() {
    // Initialize Firebase Admin
    const serviceAccount = require('../../src/firebase/giggle-1b0b0-firebase-adminsdk-fbsvc-3cf854c29c.json');

    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
  }
  async sendNotification(
    userId: number,
    title: string,
    body: string,
    data?: Record<string, any>
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { fcmToken: true },
    });

    if (!user?.fcmToken) {
      throw new Error('User FCM token not found');
    }

    const message = {
      notification: { title, body },
      data: Object.entries(data || {}).reduce((acc, [key, value]) => {
        acc[key] = String(value);
        return acc;
      }, {} as Record<string, string>),
      token: user.fcmToken,
    };

    let attempts = 0;
    while (attempts < 3) {
      try {
        const response = await admin.messaging().send(message);
        return response;
      } catch (error) {
        attempts++;
        console.error(`Attempt ${attempts} failed:`, error.message);
        if (attempts >= 3) {
          throw new Error('Failed to send notification after 3 attempts');
        }
        await new Promise(res => setTimeout(res, 1000)); // optional: 1s backoff
      }
    }
  }


  async sendNotificationToMultipleUsers(
    userIds: number[],
    title: string,
    body: string,
    data?: Record<string, any>
  ) {
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { fcmToken: true },
    });

    const tokens = users.map(u => u.fcmToken).filter(Boolean);

    if (tokens.length === 0) {
      throw new Error('No valid FCM tokens found');
    }

    const message = {
      notification: { title, body },
      data: Object.entries(data || {}).reduce((acc, [key, value]) => {
        acc[key] = String(value);
        return acc;
      }, {} as Record<string, string>),
      tokens,
    };

    let attempts = 0;
    const messaging = admin.messaging() as any;

    while (attempts < 3) {
      try {
        const response = await messaging.sendMulticast(message);
        return response;
      } catch (error) {
        attempts++;
        console.error(`Multicast attempt ${attempts} failed:`, error.message);
        if (attempts >= 3) {
          throw new Error('Failed to send notifications after 3 attempts');
        }
        await new Promise(res => setTimeout(res, 1000));
      }
    }
  }

} 