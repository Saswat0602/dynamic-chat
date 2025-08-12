'use client';

import React from 'react';
import { useCall } from '../../context/CallContext';
import { CallParticipant } from '../../types/callTypes';
import { 
  Mic, 
  MicOff,
  Video, 
  VideoOff,
  User 
} from 'lucide-react';

interface CallParticipantsProps {
  participants?: CallParticipant[];
  className?: string;
}

export const CallParticipants: React.FC<CallParticipantsProps> = ({ 
  participants,
  className = '' 
}) => {
  const { callState } = useCall();
  
  const displayParticipants = participants || callState.participants;

  if (displayParticipants.length === 0) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <div className="text-center text-gray-500">
          <User className="w-12 h-12 mx-auto mb-2" />
          <p>No participants in call</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}>
      {displayParticipants.map((participant) => (
        <div
          key={participant.id}
          className="relative bg-gray-800 rounded-lg p-4 border border-gray-700"
        >
          {/* Participant Video/Avatar */}
          <div className="aspect-video bg-gray-700 rounded-lg mb-3 flex items-center justify-center">
            {participant.user?.profilePicture ? (
              <img
                src={participant.user.profilePicture}
                alt={participant.user.name}
                className="w-full h-full object-cover rounded-lg"
              />
            ) : (
                              <div className="flex items-center justify-center w-full h-full">
                  <User className="w-16 h-16 text-gray-400" />
                </div>
            )}
          </div>

          {/* Participant Info */}
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="font-medium text-white truncate">
                {participant.user?.name || `User ${participant.userId}`}
              </h3>
              <p className="text-sm text-gray-400">
                {participant.role === 'OWNER' ? 'Host' : 'Participant'}
              </p>
            </div>

            {/* Audio/Video Status */}
            <div className="flex items-center space-x-2">
              {/* Audio Status */}
              <div className="flex items-center">
                {participant.userId === callState.participants.find(p => p.role === 'OWNER')?.userId ? (
                  // Current user's audio status
                  callState.isMuted ? (
                    <MicOff className="w-4 h-4 text-red-400" />
                  ) : (
                    <Mic className="w-4 h-4 text-green-400" />
                  )
                ) : (
                  // Other participants (would need real-time updates)
                  <MicrophoneIcon className="w-4 h-4 text-green-400" />
                )}
              </div>

              {/* Video Status */}
              {callState.callType === 'video' && (
                <div className="flex items-center">
                  {participant.userId === callState.participants.find(p => p.role === 'OWNER')?.userId ? (
                    // Current user's video status
                    !callState.isVideoEnabled ? (
                      <VideoOff className="w-4 h-4 text-red-400" />
                    ) : (
                      <Video className="w-4 h-4 text-green-400" />
                    )
                  ) : (
                    // Other participants (would need real-time updates)
                    <VideoCameraIcon className="w-4 h-4 text-green-400" />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Join Time */}
          <div className="mt-2 text-xs text-gray-500">
            Joined: {new Date(participant.joinedAt).toLocaleTimeString()}
          </div>
        </div>
      ))}
    </div>
  );
};
