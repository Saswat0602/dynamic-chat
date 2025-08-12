'use client';

import React from 'react';
import { useCall } from '../../context/CallContext';
import { useEffect, useRef } from 'react';
import { Call as StreamCall } from '@stream-io/video-react-sdk';
import { useCallManager } from '@/hooks/useCallManager';
import { 
  Video, 
  VideoOff,
  Mic, 
  MicOff,
  Monitor,
  X,
  Minimize2
} from 'lucide-react';

interface CallControlsProps {
  onEndCall?: () => void;
  className?: string;
}

export const CallControls: React.FC<CallControlsProps> = ({ 
  onEndCall, 
  className = '' 
}) => {
  const { 
    callState, 
    toggleMute, 
    toggleVideo, 
    toggleScreenShare,
    leaveCall 
  } = useCall();
  const { joinStreamRoom, leaveStreamRoom } = useCallManager() as {
    joinStreamRoom: (callType: 'audio'|'video', callId: string) => Promise<StreamCall | null>;
    leaveStreamRoom: (call: StreamCall | null) => Promise<void>;
  };
  const streamCallRef = useRef<StreamCall | null>(null);

  useEffect(() => {
    // Keep a local ref to the current call so we can toggle tracks
    const maybeAttach = async () => {
      if (callState.isInCall && callState.callType && callState.callId && !streamCallRef.current) {
        streamCallRef.current = await joinStreamRoom(callState.callType, callState.callId);
      }
    };
    void maybeAttach();
    return () => {
      void leaveStreamRoom(streamCallRef.current);
      streamCallRef.current = null;
    };
  }, [callState.isInCall, callState.callType, callState.callId, joinStreamRoom, leaveStreamRoom]);

  const handleToggleMute = async () => {
    try {
      const c = streamCallRef.current;
      if (c) {
        const micEnabled = c.microphone.state.status === 'enabled';
        if (micEnabled) await c.microphone.disable();
        else await c.microphone.enable();
      }
    } catch {}
    toggleMute();
  };

  const handleToggleVideo = async () => {
    if (callState.callType !== 'video') return; // no video track for audio calls
    try {
      const c = streamCallRef.current;
      if (c) {
        const camEnabled = c.camera.state.status === 'enabled';
        if (camEnabled) await c.camera.disable();
        else await c.camera.enable();
      }
    } catch {}
    toggleVideo();
  };

  const handleScreenShare = async () => {
    if (callState.callType !== 'video') return; // no screen share in audio-only calls
    try {
      const c = streamCallRef.current;
      if (c) {
        const sharing = c.screenShare.state.status === 'enabled';
        if (sharing) await c.screenShare.disable();
        else await c.screenShare.enable();
      }
    } catch {}
    toggleScreenShare();
  };

  const handleEndCall = () => {
    try {
      if (onEndCall) {
        onEndCall();
      } else {
        leaveCall();
      }
    } catch {
      // ensure overlay closes even if async fails
      leaveCall();
    }
  };

  return (
    <div className={`flex items-center justify-center space-x-4 p-4 bg-gray-900/80 backdrop-blur-sm rounded-full shadow-xl ${className}`}>
      {/* Minimize (UI only for now) */}
      <button
        onClick={() => {
          if (typeof document !== 'undefined') {
            document.body.classList.add('call-minimized');
          }
        }}
        className="p-3 rounded-full bg-gray-700 hover:bg-gray-600 text-white"
        title="Minimize"
      >
        <Minimize2 className="w-6 h-6" />
      </button>
      {/* Mute/Unmute Button */}
      <button
        onClick={handleToggleMute}
        className={`p-3 rounded-full transition-all duration-200 ${
          callState.isMuted 
            ? 'bg-red-500 hover:bg-red-600 text-white' 
            : 'bg-gray-700 hover:bg-gray-600 text-white'
        }`}
        title={callState.isMuted ? 'Unmute' : 'Mute'}
      >
        {callState.isMuted ? (
          <MicOff className="w-6 h-6" />
        ) : (
          <Mic className="w-6 h-6" />
        )}
      </button>

      {/* Video On/Off Button */}
      {callState.callType === 'video' && (
        <button
          onClick={handleToggleVideo}
          className={`p-3 rounded-full transition-all duration-200 ${
            !callState.isVideoEnabled 
              ? 'bg-red-500 hover:bg-red-600 text-white' 
              : 'bg-gray-700 hover:bg-gray-600 text-white'
          }`}
          title={callState.isVideoEnabled ? 'Turn off video' : 'Turn on video'}
        >
          {callState.isVideoEnabled ? (
            <Video className="w-6 h-6" />
          ) : (
            <VideoOff className="w-6 h-6" />
          )}
        </button>
      )}

      {/* Screen Share Button (video calls only) */}
      {callState.callType === 'video' && (
        <button
          onClick={handleScreenShare}
          className={`p-3 rounded-full transition-all duration-200 ${
            callState.isScreenSharing 
              ? 'bg-blue-500 hover:bg-blue-600 text-white' 
              : 'bg-gray-700 hover:bg-gray-600 text-white'
          }`}
          title={callState.isScreenSharing ? 'Stop sharing' : 'Share screen'}
        >
          <Monitor className="w-6 h-6" />
        </button>
      )}

      {/* End Call Button */}
      <button
        onClick={handleEndCall}
        className="p-3 rounded-full bg-red-500 hover:bg-red-600 text-white transition-all duration-200"
        title="End call"
      >
        <X className="w-6 h-6" />
      </button>
    </div>
  );
};
