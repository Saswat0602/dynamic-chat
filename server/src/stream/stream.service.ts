import { Injectable, Logger } from '@nestjs/common';
import { StreamClient } from '@stream-io/node-sdk';
import { PrismaService } from '../utils/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StreamService {
  private readonly logger = new Logger(StreamService.name);
  private streamClient: StreamClient | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
    private readonly config: ConfigService,
  ) {
    // Lazy init in getClient()
  }

  private getClient(): StreamClient {
    if (this.streamClient) return this.streamClient;
    const apiKey = this.config.get<string>('STREAM_API_KEY') || process.env.STREAM_API_KEY;
    const secret = this.config.get<string>('STREAM_SECRET_KEY') || process.env.STREAM_SECRET_KEY;
    if (!apiKey || !secret) {
      throw new Error('Stream configuration missing. Set STREAM_API_KEY and STREAM_SECRET_KEY');
    }
    this.streamClient = new StreamClient(apiKey, secret);
    return this.streamClient;
  }

  async generateUserToken(userId: string): Promise<string> {
    return this.getClient().generateUserToken({ user_id: userId });
  }

  async getOrCreateCall(callType: string, callId: string, createdById: number) {
    // Map call types to valid Stream.io call types
    let streamCallType = callType;
    if (callType === 'video') {
      streamCallType = 'default'; // Use 'default' for video calls
    } else if (callType === 'audio') {
      streamCallType = 'audio_room'; // Use 'audio_room' for audio calls
    }

    const call = this.getClient().video.call(streamCallType, callId);
    try {
      await call.get();
      return call;
    } catch {
      await call.create({ data: { created_by_id: String(createdById) } });
      return call;
    }
  }

  async createCallSession(params: {
    callType: 'audio' | 'video' | string;
    callId: string;
    createdById: number;
    participantIds: number[];
    conversationId?: number;
  }) {
    const { callType, callId, createdById, participantIds, conversationId } = params;

    // Map call types to valid Stream.io call types
    let streamCallType = callType;
    if (callType === 'video') {
      streamCallType = 'default'; // Use 'default' for video calls
    } else if (callType === 'audio') {
      streamCallType = 'audio_room'; // Use 'audio_room' for audio calls
    }

    const call = await this.getOrCreateCall(streamCallType, callId, createdById);

    // Add members in Stream
    if (participantIds?.length) {
      await call.updateCallMembers({
        update_members: participantIds.map((id) => ({ user_id: String(id), role: 'user' })),
      });
    }

    // Persist session and participants
    const session = await this.prisma.callSession.create({
      data: {
        callId,
        callType,
        createdById,
        conversationId: conversationId ?? null,
        status: 'RINGING',
        participants: {
          create: Array.from(new Set([createdById, ...participantIds])).map((userId) => ({
            userId,
            role: userId === createdById ? 'OWNER' : 'MEMBER',
            joinedAt: new Date(),
          })),
        },
      },
      include: { participants: true },
    });

    // Send FCM notification to invitees (exclude creator)
    const inviteeIds = participantIds.filter((id) => id !== createdById);
    if (inviteeIds.length) {
      try {
        await this.notificationService.sendNotificationToMultipleUsers(
          inviteeIds,
          'Incoming call',
          callType === 'audio' ? 'Audio call' : 'Video call',
          {
            type: 'call_invite',
            callType,
            callId,
            createdById: String(createdById),
          },
        );
      } catch (err: any) {
        this.logger.error('Failed to send call invite notifications', err?.message || err);
      }
    }

    return { sessionId: session.id, callId, callType };
  }

  async updateCallStatus(callId: string, status: 'ONGOING' | 'ENDED' | 'MISSED') {
    const session = await this.prisma.callSession.findFirst({ where: { callId, endedAt: null } });
    if (!session) return null;
    const data: any = { status };
    if (status === 'ENDED' || status === 'MISSED') {
      data.endedAt = new Date();
    }
    return this.prisma.callSession.update({ where: { id: session.id }, data });
  }

  async addParticipants(callId: string, userIds: number[]) {
    const call = this.getClient().video.call('default', callId);
    await call.updateCallMembers({
      update_members: userIds.map((id) => ({ user_id: String(id), role: 'user' })),
    });

    const session = await this.prisma.callSession.findFirst({ where: { callId, endedAt: null } });
    if (!session) return;
    await this.prisma.callParticipant.createMany({
      data: userIds.map((uid) => ({ callSessionId: session.id, userId: uid, role: 'MEMBER' })),
      skipDuplicates: true,
    });
  }

  async handleWebhook(event: any) {
    try {
      const type: string | undefined = event?.type || event?.eventType;
      const callType: string | undefined = event?.call?.type || event?.call_type;
      const callId: string | undefined = event?.call?.id || event?.call_id || (event?.call_cid?.split(':')[1]);

      if (!callId) return;

      if (type === 'call.ended') {
        await this.updateCallStatus(callId, 'ENDED');
      } else if (type === 'call.started' || type === 'call.joined') {
        await this.updateCallStatus(callId, 'ONGOING');
      }

      // Optionally sync participants on member added/removed
      if (type === 'call.member_added' && event?.member?.user_id) {
        const userIdNum = Number(event.member.user_id);
        if (!Number.isNaN(userIdNum)) {
          await this.addParticipants(callId, [userIdNum]);
        }
      }
    } catch (err: any) {
      this.logger.error('Webhook handling failed', err?.message || err);
    }
  }
}


