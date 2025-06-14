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
        'Test Notification',
        'This is a test notification from the server',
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
} 

