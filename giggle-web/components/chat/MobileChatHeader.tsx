'use client';

import React from 'react';
import Image from 'next/image';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { Chat } from '@/types/chatDashboardTypes';
import { getUserInitials, formatLastSeen } from '@/utils/chatHelper';
import { useGlobalContext } from '@/context/GlobalContext';

interface MobileChatHeaderProps {
  chat: Chat | null;
  onBackClick: () => void;
  onProfileClick: () => void;
}

const MobileChatHeader: React.FC<MobileChatHeaderProps> = ({ chat, onBackClick, onProfileClick }) => {
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const { chatStatuses } = useGlobalContext();

  if (!chat) {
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
      return 'Online';
    }

    if (lastSeen) {
      return formatLastSeen(lastSeen);
    }

    return 'Last seen recently';
  };

  return (
    <div className="flex items-center px-3 py-4 border-b shadow-sm"
      style={{
        borderColor: 'var(--divider)',
        backgroundColor: 'var(--surface)'
      }}>
      <button
        className="p-2 rounded-full mr-1"
        style={{
          backgroundColor: 'transparent',
          color: 'var(--on-surface)'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'var(--selected)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
        }}
        onClick={onBackClick}
        aria-label="Back to chat list"
      >
        <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-left">
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        </svg>
      </button>

      {/* Clickable avatar */}
      <div className="relative">
        <div
          className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center text-sm font-semibold mr-3"
          onClick={onProfileClick}
          style={{
            backgroundColor: chat.avatar ? 'transparent' : 'var(--primary)',
            color: chat.avatar ? 'transparent' : 'var(--on-primary)'
          }}
        >
          {chat.avatar ? (
            <Image
              src={chat.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(chat.name || 'User')}
              alt={chat.name}
              width={40}
              height={40}
              className="w-10 h-10 rounded-full object-cover pointer-events-none"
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

      {/* Clickable name */}
      <div
        className="flex-1 min-w-0 cursor-pointer hover:opacity-80 transition-opacity"
        onClick={onProfileClick}
      >
        <div className="font-semibold text-lg truncate" style={{ color: 'var(--on-surface)' }}>
          {chat.name}
        </div>
        <div className="text-xs truncate" style={{ color: 'var(--on-surface-variant)' }}>
          {getStatusText()}
        </div>
      </div>
    </div>
  );
};

export default MobileChatHeader;
