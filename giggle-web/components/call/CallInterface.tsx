'use client';

import React, { useEffect } from 'react';
import { useCall } from '../../context/CallContext';
import { useCallManager } from '../../hooks/useCallManager';
import { CallControls } from './CallControls';
import { CallParticipants } from './CallParticipants';
import { Phone, Video } from 'lucide-react';
import { useSocket } from '@/context/SocketContext';
import { useStreamVideo } from '@/context/StreamVideoContext';
import { Call as StreamCall } from '@stream-io/video-react-sdk';

interface CallInterfaceProps {
  className?: string;
}

export const CallInterface: React.FC<CallInterfaceProps> = ({ className = '' }) => {
  const { callState } = useCall();
  const { endCall, joinStreamRoom, leaveStreamRoom } = useCallManager();
  const { socket } = useSocket();
  const { addParticipant, updateCallStatus } = useCall();
  const streamCallRef = React.useRef<StreamCall | null>(null);

  // Auto-end call when status changes to ENDED
  useEffect(() => {
    if (callState.status === 'ENDED') {
      const timer = setTimeout(() => {
        // This will be handled by the context
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [callState.status]);

  // Listen for realtime call events to update UI on caller side
  useEffect(() => {
    if (!socket || !callState.callId) return;

    const handleParticipantJoined = (data: { callId: string; participants: { userId: number; joinedAt?: string }[] }): void => {
      if (data.callId !== callState.callId) return;
      // Add any new participants locally and mark status ongoing
      const existingUserIds = new Set(callState.participants.map(p => p.userId));
      data.participants.forEach(p => {
        if (!existingUserIds.has(p.userId)) {
          addParticipant({
            id: 0,
            userId: p.userId,
            callSessionId: 0,
            role: 'MEMBER',
            joinedAt: p.joinedAt || new Date().toISOString(),
            user: undefined as { id: number; name: string; email: string; profilePicture?: string } | undefined,
          });
        }
      });
      updateCallStatus('ONGOING');
    };

    const handleStatusUpdated = (data: { callId: string; status: 'RINGING'|'ONGOING'|'ENDED'|'MISSED' }): void => {
      if (data.callId !== callState.callId) return;
      updateCallStatus(data.status);
      if (data.status === 'MISSED' || data.status === 'ENDED') {
        // Gracefully close overlay
        setTimeout(() => {
          try { endCall(); } catch {}
        }, 300);
      }
    };

    socket.on('callParticipantJoined', handleParticipantJoined);
    socket.on('callStatusUpdated', handleStatusUpdated);
    return () => {
      socket.off('callParticipantJoined', handleParticipantJoined);
      socket.off('callStatusUpdated', handleStatusUpdated);
    };
  }, [socket, callState.callId, callState.participants, addParticipant, endCall, updateCallStatus]);

  // Join/leave Stream room on call lifecycle
  useEffect(() => {
    let cancelled = false;
    const connect = async () => {
      if (callState.isInCall && callState.callId && callState.callType) {
        try {
          const call = await joinStreamRoom(callState.callType, callState.callId);
          if (!cancelled) {
            streamCallRef.current = call;
          }
        } catch (e) {
          console.error('[CallInterface] Failed to join Stream room', e);
          // Don't fail the call UI - user can still see the interface
          // but mic/camera controls won't work
        }
      }
    };
    connect();
    return () => {
      cancelled = true;
      void leaveStreamRoom(streamCallRef.current);
      streamCallRef.current = null;
    };
  }, [callState.isInCall, callState.callId, callState.callType, joinStreamRoom, leaveStreamRoom]);

  if (!callState.isInCall) {
    return null;
  }

  return (
    <div className={`fixed inset-0 z-[9999] bg-black ${className}`}>
      {/* Minimal Header */}
      <div className="absolute top-0 left-0 right-0 z-10 p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3 text-white">
          {callState.callType === 'video' ? <Video className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
          <span className="font-medium">{callState.callType === 'video' ? 'Video' : 'Audio'} call</span>
        </div>
        {callState.status && (
          <span className={`px-2 py-1 rounded-full text-xs text-white ${
            callState.status === 'RINGING' ? 'bg-yellow-500/40' :
            callState.status === 'ONGOING' ? 'bg-green-600/50' :
            callState.status === 'ENDED' ? 'bg-gray-600/50' : 'bg-red-600/50'
          }`}>
            {callState.status}
          </span>
        )}
      </div>

      {/* Main Content */}
      <div className="h-full flex flex-col relative">
        {/* Participants Grid */}
        <div className="flex-1 p-4 pt-14">
          <CallParticipants className="h-full" />
        </div>

        {/* Call Controls */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50">
          <CallControls onEndCall={endCall} />
        </div>
      </div>

      {/* Call Status Overlay */}
      {callState.status === 'RINGING' && callState.participants.filter(p => !!p.joinedAt).length <= 1 && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center pointer-events-none">
          <div className="text-center text-white">
            <div className="animate-pulse">
              <Phone className="w-16 h-16 mx-auto mb-4 text-blue-400" />
              <h2 className="text-xl font-semibold mb-2">Calling...</h2>
              <p className="text-gray-300">
                Waiting for participants to join
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Call Ended Overlay */}
      {callState.status === 'ENDED' && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center pointer-events-none">
          <div className="text-center text-white">
            <Phone className="w-16 h-16 mx-auto mb-4 text-red-400" />
            <h2 className="text-xl font-semibold mb-2">Call Ended</h2>
            <p className="text-gray-300">
              The call has been ended
            </p>
          </div>
        </div>
      )}
    </div>
  );
};