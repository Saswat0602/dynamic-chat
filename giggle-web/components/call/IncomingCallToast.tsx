'use client';

import React from 'react';
import { Phone, Video, X } from 'lucide-react';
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
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100000] pointer-events-auto"> 
      <div className="flex items-center gap-4 px-4 py-3 rounded-xl shadow-lg" style={{ background: 'var(--surface)', color: 'var(--on-surface)' }}>
        <div className="flex items-center justify-center w-10 h-10 rounded-full" style={{ background: 'var(--surface-variant)' }}>
          {callType === 'audio' ? <Phone className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </div>
        <div className="min-w-[200px]">
          <div className="font-medium">Incoming {callType === 'audio' ? 'Audio' : 'Video'} call</div>
          <div className="text-sm opacity-70">from {creatorName ? creatorName : `User ${createdById}`}</div>
        </div>
        <button onClick={handleAccept} className="px-4 py-2 rounded-lg text-white font-medium" style={{ background: 'var(--primary)' }}>
          Accept
        </button>
        <button onClick={handleDecline} className="px-3 py-2 rounded-lg" style={{ background: 'var(--surface-variant)', color: 'var(--on-surface)' }}>
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default IncomingCallToast;