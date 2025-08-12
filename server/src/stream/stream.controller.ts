import { Body, Controller, Get, Param, Post, Delete, Query, UseGuards, Request } from '@nestjs/common';
import { StreamService } from './stream.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('stream')
export class StreamController {
  constructor(private readonly streamService: StreamService) {}

  @UseGuards(JwtAuthGuard)
  @Post('token')
  async generateToken(@Request() req) {
    const token = await this.streamService.generateUserToken(String(req.user.id));
    return { token };
  }

  @UseGuards(JwtAuthGuard)
  @Post('call/create')
  async createCall(
    @Request() req,
    @Body() body: { callId: string; callType: 'audio' | 'video' | string; participantIds: number[]; conversationId?: number }
  ) {
    const res = await this.streamService.createCallSession({
      callId: body.callId,
      callType: body.callType || 'default',
      createdById: req.user.id,
      participantIds: body.participantIds || [],
      conversationId: body.conversationId,
    });
    return res;
  }

  @UseGuards(JwtAuthGuard)
  @Post('call/status')
  async updateStatus(
    @Body() body: { callId: string; status: 'ONGOING' | 'ENDED' | 'MISSED' }
  ) {
    const res = await this.streamService.updateCallStatus(body.callId, body.status);
    return { success: true, data: res };
  }

  @UseGuards(JwtAuthGuard)
  @Post('call/add-participants')
  async addParticipants(
    @Body() body: { callId: string; userIds: number[] }
  ) {
    await this.streamService.addParticipants(body.callId, body.userIds || []);
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('call/:callType/:callId')
  async getOrCreate(
    @Param('callType') callType: string,
    @Param('callId') callId: string,
    @Request() req,
  ) {
    await this.streamService.getOrCreateCall(callType, callId, req.user.id);
    return { callId, callType };
  }

  // Webhook endpoint for Stream events
  @Post('webhook')
  async webhook(@Body() body: any) {
    await this.streamService.handleWebhook(body);
    return { ok: true };
  }

  // Get call logs for a user
  @UseGuards(JwtAuthGuard)
  @Get('call-logs')
  async getCallLogs(
    @Request() req,
    @Query('userId') userId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('status') status?: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED'
  ) {
    const params = {
      userId: userId ? parseInt(userId) : req.user.id,
      limit: limit ? parseInt(limit) : 20,
      offset: offset ? parseInt(offset) : 0,
      status,
    };
    
    const result = await this.streamService.getCallLogs(params);
    return result;
  }

  // Delete a call log
  @UseGuards(JwtAuthGuard)
  @Delete('call-logs/:callId')
  async deleteCallLog(
    @Param('callId') callId: string,
    @Request() req
  ) {
    const result = await this.streamService.deleteCallLog(callId, req.user.id);
    return result;
  }

  // Get call session details
  @UseGuards(JwtAuthGuard)
  @Get('call-session/:callId')
  async getCallSession(
    @Param('callId') callId: string,
    @Request() req
  ) {
    const session = await this.streamService.getCallSession(callId);
    return session;
  }

  // Get call statistics
  @UseGuards(JwtAuthGuard)
  @Get('call-stats')
  async getCallStats(
    @Request() req,
    @Query('userId') userId?: string
  ) {
    const targetUserId = userId ? parseInt(userId) : req.user.id;
    const stats = await this.streamService.getCallStats(targetUserId);
    return stats;
  }
}


