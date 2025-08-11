// stream.service.ts
import { Injectable } from '@nestjs/common';
import { StreamVideoServerAPI } from '@stream-io/node-sdk';

@Injectable()
export class StreamService {
  private streamClient: StreamVideoServerAPI;

  constructor() {
    this.streamClient = new StreamVideoServerAPI({
      apiKey: process.env.STREAM_API_KEY,
      secret: process.env.STREAM_SECRET_KEY,
    });
  }

  // Generate user token for authentication
  async generateUserToken(userId: string): Promise<string> {
    return this.streamClient.createToken(userId);
  }

  // Create a call
  async createCall(callId: string, callType: string = 'default', createdById: string) {
    const call = this.streamClient.call(callType, callId);
    
    await call.create({
      data: {
        created_by_id: createdById,
      },
    });

    return call;
  }

  // Get or create a call
  async getOrCreateCall(callId: string, callType: string = 'default', userId: string) {
    const call = this.streamClient.call(callType, callId);
    
    try {
      await call.get();
      return call;
    } catch (error) {
      // Call doesn't exist, create it
      return this.createCall(callId, callType, userId);
    }
  }

  // Add members to a call
  async addMembersToCall(callType: string, callId: string, members: string[]) {
    const call = this.streamClient.call(callType, callId);
    
    await call.updateCallMembers({
      update_members: members.map(userId => ({
        user_id: userId,
        role: 'user'
      }))
    });
  }

  // Send call notification (integrate with your Firebase notifications)
  async sendCallNotification(callId: string, callType: string, fromUserId: string, toUserIds: string[]) {
    // You can integrate this with your existing Firebase notification system
    // or use Stream's built-in notifications
    const call = this.streamClient.call(callType, callId);
    
    // Example: Ring users
    await call.notify({
      users: toUserIds.map(id => ({ id }))
    });
  }
}

// stream.controller.ts
import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { StreamService } from './stream.service';

@Controller('stream')
export class StreamController {
  constructor(private readonly streamService: StreamService) {}

  @Post('token')
  async generateToken(@Body('userId') userId: string) {
    const token = await this.streamService.generateUserToken(userId);
    return { token };
  }

  @Post('call/create')
  async createCall(@Body() body: { callId: string; callType: string; createdById: string }) {
    const call = await this.streamService.createCall(body.callId, body.callType, body.createdById);
    return { callId: body.callId, callType: body.callType };
  }

  @Post('call/invite')
  async inviteToCall(@Body() body: { 
    callId: string; 
    callType: string; 
    fromUserId: string; 
    toUserIds: string[] 
  }) {
    await this.streamService.addMembersToCall(body.callType, body.callId, body.toUserIds);
    await this.streamService.sendCallNotification(
      body.callId, 
      body.callType, 
      body.fromUserId, 
      body.toUserIds
    );
    return { success: true };
  }

  @Get('call/:callType/:callId')
  async getCall(@Param('callType') callType: string, @Param('callId') callId: string) {
    const call = await this.streamService.getOrCreateCall(callId, callType, 'system');
    return { callId, callType };
  }
}





# Backend (.env)
STREAM_API_KEY=your_stream_api_key
STREAM_SECRET_KEY=your_stream_secret_key

# Frontend (.env.local for Next.js)
NEXT_PUBLIC_STREAM_API_KEY=your_stream_api_key

# React Native (.env)
EXPO_PUBLIC_STREAM_API_KEY=your_stream_api_key






// In your NestJS backend
async sendCallNotificationViaFirebase(callId: string, fromUser: any, toUserIds: string[]) {
  // Use your existing Firebase notification service
  await this.firebaseService.sendNotification({
    userIds: toUserIds,
    title: `Incoming call from ${fromUser.name}`,
    body: 'Tap to answer',
    data: {
      type: 'call',
      callId,
      callType: 'video',
      fromUserId: fromUser.id
    }
  });
}




<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />