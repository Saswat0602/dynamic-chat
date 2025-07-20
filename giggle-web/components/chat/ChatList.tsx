import React from 'react';
import Image from 'next/image';
import { useGetUserConversationsQuery } from '@/redux/slices/conversationsApi';
import type { Chat } from '@/types/chatDashboardTypes';

interface ChatListProps {
  onSelectConversation: (chat: Chat) => void;
  selectedConversationId: number | null;
}

const ChatList: React.FC<ChatListProps> = ({ onSelectConversation, selectedConversationId }) => {
  const { data: conversations = [], isLoading } = useGetUserConversationsQuery();

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-[var(--divider)]">
        <input
          type="text"
          placeholder="Search chats"
          className="w-full px-3 py-2 rounded-lg bg-[var(--input-background)] border border-[var(--border)] focus:outline-none"
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-sm">Loading...</div>
        ) : (
          conversations.map((chat: Chat) => (
            <div
              key={chat.id}
              className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-[var(--selected)] transition-colors border-b border-[var(--divider)] ${selectedConversationId === chat.id ? 'bg-[var(--selected)]' : ''}`}
              onClick={() => onSelectConversation(chat)}
            >
              <Image
                src={chat.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(chat.name || 'User')}
                alt={chat.name}
                width={48}
                height={48}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <span className="font-semibold truncate">{chat.name}</span>
                  <span className="text-xs text-[var(--on-surface-variant)]">{chat.time}</span>
                </div>
                <div className="text-sm text-[var(--on-surface-variant)] truncate">
                  {typeof chat.lastMessage === 'string'
                    ? chat.lastMessage
                    : chat.lastMessageObj?.content || ''}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ChatList;
