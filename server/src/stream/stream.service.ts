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
            joinedAt: userId === createdById ? new Date() : null,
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
          // Ensure participant exists and mark joinedAt if missing
          const session = await this.prisma.callSession.findFirst({ where: { callId, endedAt: null } });
          if (session) {
            const existing = await this.prisma.callParticipant.findFirst({
              where: { callSessionId: session.id, userId: userIdNum },
            });
            if (!existing) {
              await this.prisma.callParticipant.create({
                data: { callSessionId: session.id, userId: userIdNum, role: 'MEMBER', joinedAt: new Date() },
              });
            } else if (!existing.joinedAt) {
              await this.prisma.callParticipant.update({
                where: { id: existing.id },
                data: { joinedAt: new Date() },
              });
            }
          }
        }
      }
    } catch (err: any) {
      this.logger.error('Webhook handling failed', err?.message || err);
    }
  }

  async getCallLogs(params: {
    userId: number;
    limit?: number;
    offset?: number;
    status?: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED';
  }) {
    const { userId, limit = 20, offset = 0, status } = params;

    const where: any = {
      OR: [
        { createdById: userId },
        { participants: { some: { userId } } }
      ]
    };

    if (status) {
      where.status = status;
    }

    const [calls, total] = await Promise.all([
      this.prisma.callSession.findMany({
        where,
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  profilePicture: true,
                }
              }
            }
          },
          // fetch relation to determine direction quickly
          // createdBy already used for direction
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true,
              profilePicture: true,
            }
          }
        },
        orderBy: { startedAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.callSession.count({ where })
    ]);

    // enrich with computed fields for UI (direction, duration)
    const enriched = calls.map((c) => {
      const durationSec = c.startedAt && c.endedAt ? Math.floor((c.endedAt.getTime() - c.startedAt.getTime()) / 1000) : 0;
      return {
        ...c,
        durationSec,
      } as any;
    });

    return {
      calls: enriched,
      total,
      hasMore: offset + limit < total,
    };
  }

  async deleteCallLog(callId: string, userId: number) {
    const session = await this.prisma.callSession.findFirst({
      where: { 
        callId,
        OR: [
          { createdById: userId },
          { participants: { some: { userId } } }
        ]
      }
    });

    if (!session) {
      throw new Error('Call log not found or access denied');
    }

    // Delete participants first
    await this.prisma.callParticipant.deleteMany({
      where: { callSessionId: session.id }
    });

    // Delete the session
    await this.prisma.callSession.delete({
      where: { id: session.id }
    });

    return {
      success: true,
      message: 'Call log deleted successfully'
    };
  }

  async getCallSession(callId: string) {
    const session = await this.prisma.callSession.findFirst({
      where: { callId },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                profilePicture: true,
              }
            }
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            profilePicture: true,
          }
        }
      }
    });

    if (!session) {
      throw new Error('Call session not found');
    }

    return session;
  }

  async getCallStats(userId: number) {
    const sessions = await this.prisma.callSession.findMany({
      where: {
        OR: [
          { createdById: userId },
          { participants: { some: { userId } } }
        ],
        status: { in: ['ENDED', 'MISSED'] }
      },
      include: {
        participants: {
          where: { userId }
        }
      }
    });

    const totalCalls = sessions.length;
    const missedCalls = sessions.filter(s => s.status === 'MISSED').length;
    
    let totalDuration = 0;
    sessions.forEach(session => {
      if (session.startedAt && session.endedAt) {
        const duration = new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime();
        totalDuration += duration;
      }
    });

    const averageDuration = totalCalls > 0 ? totalDuration / totalCalls : 0;

    return {
      totalCalls,
      totalDuration: Math.floor(totalDuration / 1000), // in seconds
      missedCalls,
      averageDuration: Math.floor(averageDuration / 1000), // in seconds
    };
  }
}


