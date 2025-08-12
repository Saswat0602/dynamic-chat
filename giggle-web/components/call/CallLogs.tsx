"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useCallManager } from "@/hooks/useCallManager";
import { useAuth } from "@/hooks/useAuth";
import { 
  Phone, 
  Clock, 
  Trash2, 
  Calendar,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed
} from "lucide-react";
import { CallSession, CallParticipant } from '@/types/callTypes';
import Image from 'next/image';

interface CallLogsProps {
  className?: string;
}

interface ProcessedCall extends CallSession {
  durationSec: number;
  direction: 'incoming' | 'outgoing' | 'missed';
  otherName: string;
  otherAvatar?: string;
  isVideo: boolean;
}

export const CallLogs: React.FC<CallLogsProps> = ({ className = "" }) => {
  const { callLogs, fetchCallLogs, deleteCallLog, isLoading } = useCallManager();
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'incoming' | 'outgoing' | 'missed'>('all');

  useEffect(() => {
    if (user) {
      fetchCallLogs({ userId: user.id });
    }
  }, [user, fetchCallLogs]);

  const processed = useMemo(() => {
    const data = [...callLogs]
      .map((c) => {
        const rawDuration = (c as CallSession & { durationSec?: number }).durationSec ?? (c.startedAt && c.endedAt ? Math.floor((new Date(c.endedAt).getTime() - new Date(c.startedAt).getTime()) / 1000) : 0);
        const direction = directionFor(c, user);
        const other = otherUserFor(c, user);
        const isVideo = c.callType === "video";
        // If call never connected (missed/ringing or only caller joined), force 0 duration
        const joinedCount = c.participants.filter((p) => !!p.joinedAt).length;
        const durationSec = (c.status === "MISSED" || c.status === "RINGING" || joinedCount <= 1) ? 0 : rawDuration;
        return {
          ...c,
          durationSec,
          direction,
          otherName: other?.name || `User ${other?.id ?? ""}`,
          otherAvatar: other?.profilePicture,
          isVideo,
        } as ProcessedCall;
      })
      .filter((c) => {
        if (filter === 'all') return true;
        return c.direction === filter;
      })
      .sort((a, b) => new Date(b.startedAt || '').getTime() - new Date(a.startedAt || '').getTime());
    return data;
  }, [callLogs, filter, user]);

  const formatDuration = (seconds: number) => {
    if (seconds === 0) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const getDirectionIcon = (direction: string) => {
    switch (direction) {
      case 'incoming':
        return <PhoneIncoming className="w-4 h-4 text-green-500" />;
      case 'outgoing':
        return <PhoneOutgoing className="w-4 h-4 text-blue-500" />;
      case 'missed':
        return <PhoneMissed className="w-4 h-4 text-red-500" />;
      default:
        return <Phone className="w-4 h-4 text-gray-500" />;
    }
  };

  const handleDelete = async (callId: string) => {
    if (confirm('Are you sure you want to delete this call log?')) {
      await deleteCallLog(callId);
    }
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <div className="text-center text-gray-500">
          <Clock className="w-8 h-8 mx-auto mb-2 animate-spin" />
          <p>Loading call logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Filter Tabs */}
      <div className="flex space-x-1 p-1 bg-gray-100 rounded-lg">
        {[
          { key: 'all', label: 'All' },
          { key: 'incoming', label: 'Incoming' },
          { key: 'outgoing', label: 'Outgoing' },
          { key: 'missed', label: 'Missed' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key as 'all' | 'incoming' | 'outgoing' | 'missed')}
            className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              filter === tab.key
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Call Logs List */}
      <div className="space-y-2">
        {processed.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Phone className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No call logs found</p>
          </div>
        ) : (
          processed.map((call) => (
            <div
              key={call.callId}
              className="flex items-center p-3 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow"
            >
              {/* Avatar */}
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center mr-3">
                {call.otherAvatar ? (
                  <Image
                    src={call.otherAvatar}
                    alt={call.otherName}
                    width={40}
                    height={40}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-medium text-gray-600">
                    {call.otherName.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                  </span>
                )}
              </div>

              {/* Call Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-gray-900 truncate">
                    {call.otherName}
                  </h3>
                  <div className="flex items-center space-x-2">
                    {getDirectionIcon(call.direction)}
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      call.isVideo 
                        ? 'bg-purple-100 text-purple-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {call.isVideo ? 'Video' : 'Audio'}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4 text-xs text-gray-500 mt-1">
                  <div className="flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatDuration(call.durationSec)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(call.startedAt || '')}</span>
                  </div>
                </div>
              </div>

              {/* Delete Button */}
              <button
                onClick={() => handleDelete(call.callId)}
                className="flex-shrink-0 p-2 text-gray-400 hover:text-red-500 transition-colors"
                title="Delete call log"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Helper functions
function directionFor(call: CallSession, currentUser: { id: number } | null): 'incoming' | 'outgoing' | 'missed' {
  if (!currentUser) return 'outgoing';
  
  const isCreator = call.createdById === currentUser.id;
  const isParticipant = call.participants.some((p: CallParticipant) => p.userId === currentUser.id);
  
  if (!isParticipant) return 'outgoing';
  
  if (call.status === 'MISSED') {
    return isCreator ? 'outgoing' : 'missed';
  }
  
  return isCreator ? 'outgoing' : 'incoming';
}

function otherUserFor(call: CallSession, currentUser: { id: number } | null): { id: number; name: string; profilePicture?: string } | null {
  if (!currentUser) return null;
  
  // Find the other participant (not the current user)
  const otherParticipant = call.participants.find((p: CallParticipant) => p.userId !== currentUser.id);
  if (otherParticipant?.user) {
    return otherParticipant.user;
  }
  
  // Fallback: if no user data, return a basic object
  if (otherParticipant) {
    return { id: otherParticipant.userId, name: `User ${otherParticipant.userId}` };
  }
  
  return null;
}

export default CallLogs;
