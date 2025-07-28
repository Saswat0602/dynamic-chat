'use client';

import React from 'react';
import Image from 'next/image';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { Chat } from '@/types/chatDashboardTypes';
import { getUserInitials, formatLastSeen } from '@/utils/chatHelper';
import { useGlobalContext } from '@/context/GlobalContext';

interface ChatHeaderProps {
  chat: Chat | null;
  onProfileClick: () => void;
  hideHeader?: boolean;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ chat, onProfileClick, hideHeader }) => {
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const { chatStatuses } = useGlobalContext();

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

  console.log('🔍 ChatHeader Debug:', {
    chatName: chat.name,
    otherUserId,
    isOnline,
    lastSeen,
    realTimeStatus,
    statusText: getStatusText()
  });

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
        {/* Online indicator for personal chats */}
        {!chat.isGroup && chat.otherUser && isOnline && (
          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
        )}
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
    </div>
  );
};

export default ChatHeader;
