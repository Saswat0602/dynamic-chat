'use client';

import React, { useEffect } from 'react';
import { useCall } from '../../context/CallContext';
import { useCallManager } from '../../hooks/useCallManager';
import { CallControls } from './CallControls';
import { CallParticipants } from './CallParticipants';
import { Phone, Video } from 'lucide-react';

interface CallInterfaceProps {
  className?: string;
}

export const CallInterface: React.FC<CallInterfaceProps> = ({ className = '' }) => {
  const { callState } = useCall();
  const { endCall } = useCallManager();

  // Auto-end call when status changes to ENDED
  useEffect(() => {
    if (callState.status === 'ENDED') {
      const timer = setTimeout(() => {
        // This will be handled by the context
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [callState.status]);

  if (!callState.isInCall) {
    return null;
  }

  return (
    <div className={`fixed inset-0 z-[9999] bg-black ${className}`}>
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/80 to-transparent p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {callState.callType === 'video' ? (
              <Video className="w-6 h-6 text-white" />
            ) : (
              <Phone className="w-6 h-6 text-white" />
            )}
            <div>
              <h1 className="text-white font-semibold">
                {callState.callType === 'video' ? 'Video Call' : 'Audio Call'}
              </h1>
              <p className="text-gray-300 text-sm">
                {callState.participants.length} participant{callState.participants.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          
          <div className="text-white text-sm">
            {callState.status && (
              <span className={`px-2 py-1 rounded-full text-xs ${
                callState.status === 'RINGING' ? 'bg-yellow-500/20 text-yellow-400' :
                callState.status === 'ONGOING' ? 'bg-green-500/20 text-green-400' :
                callState.status === 'ENDED' ? 'bg-gray-500/20 text-gray-400' :
                'bg-red-500/20 text-red-400'
              }`}>
                {callState.status}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="h-full flex flex-col relative">
        {/* Participants Grid */}
        <div className="flex-1 p-4 pt-20">
          <CallParticipants className="h-full" />
        </div>

        {/* Call Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-6 z-50">
          <CallControls 
            onEndCall={endCall}
            className="mx-auto max-w-md"
          />
        </div>
      </div>

      {/* Call Status Overlay */}
      {callState.status === 'RINGING' && (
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
