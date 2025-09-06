'use client';

import React from 'react';
import Image from 'next/image';
import type { Chat } from '@/types/chatDashboardTypes';
import { getUserInitials, formatLastSeen } from '@/utils/chatHelper';
import { useGlobalContext } from '@/context/GlobalContext';
import { Phone, Video } from 'lucide-react';
import { useCallManager } from '@/hooks/useCallManager';

interface ChatHeaderProps {
  chat: Chat | null;
  onProfileClick: () => void;
  hideHeader?: boolean;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ chat, onProfileClick, hideHeader }) => {
  const { chatStatuses } = useGlobalContext();
  const { initiateCall } = useCallManager();

  if (!chat || hideHeader) {
    return null;
  }

  // Get real-time status for the other user
  const otherUserId = chat.otherUser?.id;
  const realTimeStatus = otherUserId ? chatStatuses?.[String(otherUserId)] : null;

  // Determine online status and last seen
  const isOnline = realTimeStatus?.isOnline || chat.otherUser?.isOnline || false;
  const lastSeen = realTimeStatus?.lastSeen || chat.otherUser?.lastSeen;

  // Format status text
  const getStatusText = () => {
    if (chat.isGroup) {
      return chat.status || 'offline';
    }

    if (isOnline) {
      return 'online';
    }

    if (lastSeen) {
      return formatLastSeen(lastSeen);
    }

    return 'offline';
  };

  const canCall = Boolean(otherUserId) && !chat.isGroup;

  const handleStartCall = async (type: 'audio' | 'video') => {
    if (!canCall || !otherUserId) return;
    const conversationId = chat.id > 0 ? chat.id : undefined;
    await initiateCall(type, [otherUserId], conversationId);
  };

  return (
    <div className="flex items-center gap-3 px-6 py-4 border-b shadow-sm relative z-10"
      style={{
        borderColor: 'var(--divider)',
        backgroundColor: 'var(--surface)'
      }}>
      <div className="relative">
        <div
          className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center text-sm font-semibold relative z-20"
          onClick={onProfileClick}
          style={{
            backgroundColor: chat.avatar ? 'transparent' : 'var(--primary)',
            color: chat.avatar ? 'transparent' : 'var(--on-primary)',
            pointerEvents: 'auto'
          }}
        >
          {chat.avatar ? (
            <Image
              src={chat.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(chat.name || 'User')}
              alt={chat.name}
              width={96}
              height={96}
              quality={100}
              className="w-12 h-12 rounded-full object-cover pointer-events-none"
            />
          ) : (
            getUserInitials(chat.name || 'User')
          )}
        </div>
      </div>
      <div
        className="flex-1 min-w-0 cursor-pointer relative z-20"
        onClick={onProfileClick}
        style={{ pointerEvents: 'auto' }}
      >
        <div className="font-semibold truncate text-lg pointer-events-none" style={{ color: 'var(--on-surface)' }}>
          {chat.name}
        </div>
        <div className="text-xs capitalize pointer-events-none" style={{ color: 'var(--on-surface-variant)' }}>
          {getStatusText()}
        </div>
      </div>

      {/* Call Actions (desktop) */}
      {canCall && (
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => handleStartCall('audio')}
            className="p-2 rounded-full hover:bg-[var(--selected)]"
            title="Start audio call"
            aria-label="Start audio call"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleStartCall('video')}
            className="p-2 rounded-full hover:bg-[var(--selected)]"
            title="Start video call"
            aria-label="Start video call"
          >
            <Video className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Call Actions (mobile) */}
      {canCall && (
        <div className="flex md:hidden items-center gap-1">
          <button
            onClick={() => handleStartCall('audio')}
            className="p-2 rounded-full hover:bg-[var(--selected)]"
            title="Audio"
            aria-label="Audio"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            onClick={() => handleStartCall('video')}
            className="p-2 rounded-full hover:bg-[var(--selected)]"
            title="Video"
            aria-label="Video"
          >
            <Video className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ChatHeader;
