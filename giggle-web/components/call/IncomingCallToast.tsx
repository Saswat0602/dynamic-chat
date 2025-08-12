'use client';

import React from 'react';
import { Phone, Video, X, User, PhoneCall } from 'lucide-react';
import { useSocket } from '@/context/SocketContext';
import { useCallManager } from '@/hooks/useCallManager';
import { useAuth } from '@/hooks/useAuth';
import { callApi } from '@/api/callApi';

interface IncomingCallToastProps {
  className?: string;
}

interface IncomingCallData {
  callId: string;
  callType: 'audio' | 'video';
  createdById: number;
  participantIds: number[];
  conversationId: number;
  startedAt: string;
  creatorName?: string;
}

export const IncomingCallToast: React.FC<IncomingCallToastProps> = () => {
  const { incomingCall, setIncomingCall } = useSocket();
  const { joinExistingCall } = useCallManager();
  const { user } = useAuth();

  React.useEffect(() => {
    if (incomingCall) {
      console.log('📞 [IncomingCallToast] showing incoming call:', incomingCall);
    }
  }, [incomingCall]);

  if (!incomingCall) return null;
  const isForMe = Array.isArray(incomingCall.participantIds) && user ? incomingCall.participantIds.includes(user.id) : true;
  if (!isForMe) return null;

  const { callId, callType, createdById, creatorName } = incomingCall as IncomingCallData;

  const handleAccept = async () => {
    await joinExistingCall(callId, callType === 'audio' ? 'audio' : 'video');
    if (setIncomingCall) {
      setIncomingCall(null);
    }
  };

  const handleDecline = async () => {
    try {
      await callApi.updateCallStatus({ callId, status: 'MISSED' });
    } catch {}
    if (setIncomingCall) {
      setIncomingCall(null);
    }
  };

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100000] pointer-events-auto animate-in slide-in-from-top-4 duration-500"> 
      <div className="relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl shadow-2xl border border-white/20 max-w-sm w-full">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10 animate-pulse"></div>
        
        {/* Pulse ring animation for call icon */}
        <div className="absolute top-4 left-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 animate-ping opacity-20"></div>
            <div className="absolute inset-1 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 animate-ping opacity-40 animation-delay-75"></div>
            <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 shadow-lg">
              {callType === 'audio' ? 
                <Phone className="w-6 h-6 text-white animate-bounce" /> : 
                <Video className="w-6 h-6 text-white animate-bounce" />
              }
            </div>
          </div>
        </div>

        <div className="relative p-6 pt-4">
          <div className="flex items-start justify-between">
            <div className="ml-16 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-semibold text-gray-900">
                  Incoming {callType === 'audio' ? 'Call' : 'Video Call'}
                </h3>
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse animation-delay-150"></div>
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse animation-delay-300"></div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                  <User className="w-4 h-4 text-gray-600" />
                </div>
                <span className="text-gray-600 font-medium">
                  {creatorName || `User ${createdById}`}
                </span>
              </div>
            </div>

            <button 
              onClick={handleDecline} 
              className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors duration-200 group"
            >
              <X className="w-4 h-4 text-gray-500 group-hover:text-gray-700" />
            </button>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={handleDecline}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-all duration-200 hover:scale-105 active:scale-95 shadow-lg hover:shadow-red-500/25"
            >
              <PhoneCall className="w-4 h-4 rotate-135" />
              Decline
            </button>
            
            <button 
              onClick={handleAccept}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-medium transition-all duration-200 hover:scale-105 active:scale-95 shadow-lg hover:shadow-green-500/25 animate-pulse"
            >
              {callType === 'audio' ? <Phone className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              Accept
            </button>
          </div>
        </div>

        {/* Bottom accent line */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
      </div>
    </div>
  );
};

export default IncomingCallToast;