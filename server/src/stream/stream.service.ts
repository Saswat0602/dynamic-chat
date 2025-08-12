import { Injectable, Logger } from '@nestjs/common';
import { StreamClient } from '@stream-io/node-sdk';
import { PrismaService } from '../utils/prisma.service';
import { NotificationService } from '../notification/notification.service';
import { ChatGateway } from '../chat/chat/chat.gateway';
import { UserService } from '../chat/services/user.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StreamService {
  private readonly logger = new Logger(StreamService.name);
  private streamClient: StreamClient | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
    private readonly config: ConfigService,
    private readonly chatGateway: ChatGateway,
    private readonly userService: UserService,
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
    // Ensure user exists in Stream
    try {
      await this.getClient().upsertUsers([{
        id: userId,
        role: 'user',
      }]);
    } catch (error) {
      this.logger.warn(`Failed to upsert user ${userId} in Stream:`, error);
    }

    return this.getClient().generateUserToken({ 
      user_id: userId,
      role: 'user',
      exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour expiry
    });
  }

  async getOrCreateCall(callType: string, callId: string, createdById: number) {
    // Map call types to valid Stream.io call types
    let streamCallType = callType;
    if (callType === 'video' || callType === 'audio') {
      streamCallType = 'default';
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
    if (callType === 'video' || callType === 'audio') {
      streamCallType = 'default';
    }

    const call = await this.getOrCreateCall(streamCallType, callId, createdById);

    // Add members in Stream (include creator)
    const allMemberIds = Array.from(new Set([createdById, ...participantIds]));
    if (allMemberIds?.length) {
      await call.updateCallMembers({
        update_members: allMemberIds.map((id) => ({ user_id: String(id), role: 'user' })),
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
            user: { connect: { id: userId } },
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
      // Also emit realtime socket event to online users
      try {
        // Fetch creator name for nicer UI
        let creatorName: string | undefined;
        try {
          const creator = await this.prisma.user.findUnique({ where: { id: createdById }, select: { name: true } });
          creatorName = creator?.name || undefined;
        } catch {}

        // Emit to each online invitee directly
        for (const uid of inviteeIds) {
          const socketId = this.userService.getSocketIdByUser(uid);
          this.logger.log(`[StreamService] emitting incomingCall to user ${uid}, socketId=${socketId}`);
          if (socketId) {
            this.chatGateway.server.to(socketId).emit('incomingCall', {
              callId,
              callType,
              createdById,
              creatorName,
              participantIds,
              conversationId: conversationId ?? null,
              startedAt: new Date().toISOString(),
            });
          }
        }
      } catch (e) {
        this.logger.error('Emit incomingCall failed:', e);
      }
    }

    return { sessionId: session.id, callId, callType };
  }

  async updateCallStatus(callId: string, status: 'ONGOING' | 'ENDED' | 'MISSED') {
    const session = await this.prisma.callSession.findFirst({ where: { callId, endedAt: null }, include: { participants: true } });
    if (!session) return null;
    const data: any = { status };
    if (status === 'ENDED' || status === 'MISSED') {
      data.endedAt = new Date();
    }
    const updated = await this.prisma.callSession.update({ where: { id: session.id }, data, include: { participants: true } });

    // Emit call status update to creator and all participants
    try {
      const recipientIds = Array.from(new Set([updated.createdById, ...updated.participants.map(p => p.userId)]));
      for (const uid of recipientIds) {
        const socketId = this.userService.getSocketIdByUser(uid);
        if (socketId) {
          this.chatGateway.server.to(socketId).emit('callStatusUpdated', {
            callId,
            status,
            participants: updated.participants.map(p => ({ userId: p.userId, joinedAt: p.joinedAt })),
          });
        }
      }
    } catch (e) {
      this.logger.error('Emit callStatusUpdated failed:', e);
    }

    return updated;
  }

  async addParticipants(callId: string, userIds: number[]) {
    const session = await this.prisma.callSession.findFirst({ where: { callId, endedAt: null } });
    if (!session) return;

    let streamCallType: string = session.callType;
    if (session.callType === 'video' || session.callType === 'audio') streamCallType = 'default';

    const call = this.getClient().video.call(streamCallType, callId);
    try {
      await call.get();
    } catch {
      // If somehow missing on Stream, create it to proceed
      await call.create({ data: { created_by_id: String(session.createdById) } });
    }

    await call.updateCallMembers({
      update_members: userIds.map((id) => ({ user_id: String(id), role: 'user' })),
    });
    for (const uid of userIds) {
      const existing = await this.prisma.callParticipant.findFirst({ where: { callSessionId: session.id, userId: uid } });
      if (!existing) {
        await this.prisma.callParticipant.create({
          data: { callSessionId: session.id, userId: uid, role: 'MEMBER', joinedAt: new Date() },
        });
      } else if (!existing.joinedAt) {
        await this.prisma.callParticipant.update({ where: { id: existing.id }, data: { joinedAt: new Date() } });
      }
    }

    // Notify creator and all online participants about the join and status change
    try {
      const refreshed = await this.prisma.callSession.findUnique({ where: { id: session.id }, include: { participants: true } });
      const recipientIds = Array.from(new Set([refreshed.createdById, ...refreshed.participants.map(p => p.userId)]));
      for (const uid of recipientIds) {
        const socketId = this.userService.getSocketIdByUser(uid);
        if (socketId) {
          this.chatGateway.server.to(socketId).emit('callParticipantJoined', {
            callId,
            participants: refreshed.participants.map(p => ({ userId: p.userId, joinedAt: p.joinedAt })),
          });
          this.chatGateway.server.to(socketId).emit('callStatusUpdated', {
            callId,
            status: 'ONGOING',
            participants: refreshed.participants.map(p => ({ userId: p.userId, joinedAt: p.joinedAt })),
          });
        }
      }
    } catch (e) {
      this.logger.error('Emit callParticipantJoined/status failed:', e);
    }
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


