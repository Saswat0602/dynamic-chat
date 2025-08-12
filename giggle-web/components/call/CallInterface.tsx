'use client';

import React, { useEffect } from 'react';
import { useCall } from '../../context/CallContext';
import { useCallManager } from '../../hooks/useCallManager';
import { CallControls } from './CallControls';
import { CallParticipants } from './CallParticipants';
import { Phone, Video, Clock, Users, Signal } from 'lucide-react';
import { useSocket } from '@/context/SocketContext';

interface CallInterfaceProps {
  className?: string;
}

export const CallInterface: React.FC<CallInterfaceProps> = ({ className = '' }) => {
  const { callState, dispatch } = useCall();
  const { endCall } = useCallManager();
  const { socket } = useSocket();
  const { addParticipant, updateCallStatus } = useCall();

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

    const handleParticipantJoined = (data: { callId: string; participants: { userId: number; joinedAt?: string }[] }) => {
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
            user: undefined,
          } as any);
        }
      });
      updateCallStatus('ONGOING');
    };

    const handleStatusUpdated = (data: { callId: string; status: 'RINGING'|'ONGOING'|'ENDED'|'MISSED' }) => {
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
  }, [socket, callState.callId, callState.participants]);

  if (!callState.isInCall) {
    return null;
  }

  const activeParticipants = callState.participants.filter(p => !!p.joinedAt);
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RINGING': return 'from-amber-500 to-orange-500';
      case 'ONGOING': return 'from-green-500 to-emerald-600';
      case 'ENDED': return 'from-gray-500 to-gray-600';
      case 'MISSED': return 'from-red-500 to-red-600';
      default: return 'from-blue-500 to-purple-600';
    }
  };

  return (
    <div className={`fixed inset-0 z-[9999] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 ${className}`}>
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse animation-delay-300"></div>
        <div className="absolute top-3/4 left-3/4 w-64 h-64 bg-pink-500/10 rounded-full blur-2xl animate-pulse animation-delay-700"></div>
      </div>

      {/* Beautiful Header */}
      <div className="absolute top-0 left-0 right-0 z-10 p-6 bg-gradient-to-b from-black/30 to-transparent backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <div className={`absolute inset-0 rounded-full bg-gradient-to-r ${getStatusColor(callState.status || 'RINGING')} animate-pulse opacity-50`}></div>
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm border border-white/20">
                {callState.callType === 'video' ? 
                  <Video className="w-6 h-6 text-white" /> : 
                  <Phone className="w-6 h-6 text-white" />
                }
              </div>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-white">
                {callState.callType === 'video' ? 'Video Call' : 'Voice Call'}
              </h1>
              <div className="flex items-center space-x-2 text-white/70 text-sm">
                <Users className="w-4 h-4" />
                <span>{activeParticipants.length} participant{activeParticipants.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1">
              <Signal className="w-4 h-4 text-green-400" />
              <div className="flex space-x-1">
                <div className="w-1 h-4 bg-green-400 rounded-full animate-pulse"></div>
                <div className="w-1 h-4 bg-green-400 rounded-full animate-pulse animation-delay-150"></div>
                <div className="w-1 h-4 bg-green-400 rounded-full animate-pulse animation-delay-300"></div>
              </div>
            </div>
            
            {callState.status && (
              <div className={`px-3 py-1.5 rounded-full bg-gradient-to-r ${getStatusColor(callState.status)} text-white text-sm font-medium shadow-lg`}>
                <div className="flex items-center space-x-1">
                  {callState.status === 'ONGOING' && <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>}
                  <span className="capitalize">{callState.status.toLowerCase()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="h-full flex flex-col relative">
        {/* Participants Grid */}
        <div className="flex-1 p-6 pt-24">
          <div className="h-full relative">
            <CallParticipants className="h-full" />
            
            {/* Floating participant count */}
            {activeParticipants.length > 0 && (
              <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-sm">
                {activeParticipants.length} online
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Call Controls */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50">
          <div className="relative">
            {/* Glow effect behind controls */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-2xl blur-xl scale-110"></div>
            <div className="relative bg-black/40 backdrop-blur-xl rounded-2xl p-4 border border-white/10">
              <CallControls onEndCall={endCall} />
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Call Status Overlays */}
      {callState.status === 'RINGING' && activeParticipants.length <= 1 && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="text-center text-white max-w-md mx-auto">
            <div className="relative mb-8">
              {/* Ripple effect */}
              <div className="absolute inset-0 rounded-full bg-blue-400/20 animate-ping scale-150"></div>
              <div className="absolute inset-0 rounded-full bg-blue-400/30 animate-ping scale-125 animation-delay-300"></div>
              <div className="absolute inset-0 rounded-full bg-blue-400/40 animate-ping animation-delay-700"></div>
              <div className="relative flex items-center justify-center w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-blue-500 to-purple-600 shadow-2xl">
                <Phone className="w-12 h-12 text-white animate-bounce" />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold mb-3 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Connecting...
            </h2>
            <p className="text-white/70 text-lg mb-4">
              Waiting for participants to join
            </p>
            
            <div className="flex items-center justify-center space-x-2">
              <Clock className="w-4 h-4 text-white/50" />
              <span className="text-white/50 text-sm">This may take a moment</span>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Call Ended Overlay */}
      {callState.status === 'ENDED' && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="text-center text-white max-w-md mx-auto">
            <div className="relative mb-8">
              <div className="flex items-center justify-center w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-gray-600 to-gray-700 shadow-2xl">
                <Phone className="w-12 h-12 text-white transform rotate-12" />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold mb-3 text-gray-300">
              Call Ended
            </h2>
            <p className="text-white/60 text-lg">
              Thanks for joining the call
            </p>
            
            <div className="mt-6 px-4 py-2 rounded-lg bg-white/5 border border-white/10">
              <span className="text-white/50 text-sm">This window will close automatically</span>
            </div>
          </div>
        </div>
      )}

      {/* Call Missed Overlay */}
      {callState.status === 'MISSED' && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="text-center text-white max-w-md mx-auto">
            <div className="relative mb-8">
              <div className="flex items-center justify-center w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-red-500 to-red-600 shadow-2xl">
                <Phone className="w-12 h-12 text-white transform rotate-12" />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold mb-3 text-red-400">
              Call Missed
            </h2>
            <p className="text-white/60 text-lg">
              The call couldn't be connected
            </p>
          </div>
        </div>
      )}
    </div>
  );
};