import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @UseGuards(JwtAuthGuard)
  @Post('test')
  async sendTestNotification(@Request() req) {
    try {
      const response = await this.notificationService.sendNotification(
        req.user.id,
        'Giggle Notification',
        'This is a test notification from Giggle Team',
        { type: 'test' }
      );
      
      return {
        status: 'success',
        message: 'Test notification sent successfully',
        data: response
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message || 'Failed to send test notification'
      };
    }
  }

  @UseGuards(JwtAuthGuard)
  @Post('send')
  async sendCustomNotification(
    @Request() req,
    @Body() body: { 
      userIds: number[], 
      title: string, 
      message: string, 
      data?: any 
    }
  ) {
    try {
      const { userIds, title, message, data } = body;
      
      if (userIds.length === 1) {
        const response = await this.notificationService.sendNotification(
          userIds[0],
          title,
          message,
          data
        );
        return {
          status: 'success',
          message: 'Custom notification sent successfully',
          data: response
        };
      } else {
        const response = await this.notificationService.sendNotificationToMultipleUsers(
          userIds,
          title,
          message,
          data
        );
        return {
          status: 'success',
          message: 'Custom notifications sent successfully to multiple users',
          data: response
        };
      }
    } catch (error) {
      return {
        status: 'error',
        message: error.message || 'Failed to send custom notification'
      };
    }
  }
} 

