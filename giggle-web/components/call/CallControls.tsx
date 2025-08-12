'use client';

import React from 'react';
import { useCall } from '../../context/CallContext';
import { 
  Phone, 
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

  const handleEndCall = () => {
    try {
      if (onEndCall) {
        onEndCall();
      } else {
        leaveCall();
      }
    } catch (e) {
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
        onClick={toggleMute}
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
          onClick={toggleVideo}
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

      {/* Screen Share Button */}
      <button
        onClick={toggleScreenShare}
        className={`p-3 rounded-full transition-all duration-200 ${
          callState.isScreenSharing 
            ? 'bg-blue-500 hover:bg-blue-600 text-white' 
            : 'bg-gray-700 hover:bg-gray-600 text-white'
        }`}
        title={callState.isScreenSharing ? 'Stop sharing' : 'Share screen'}
      >
        <Monitor className="w-6 h-6" />
      </button>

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
