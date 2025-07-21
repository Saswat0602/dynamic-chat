import React, { useMemo, useEffect, useState } from 'react';
import Image from 'next/image';
import { useGetUserConversationsQuery } from '@/redux/slices/conversationsApi';
import type { Chat, UserSummary } from '@/types/chatDashboardTypes';
import { getNormalizedLastMessageObj } from '@/utils/chatHelper';
import { userApi } from '@/api/userApi';

interface ChatListProps {
  onSelectConversation: (chat: Chat) => void;
  selectedConversationId: number | null;
  searchQuery: string;
  onStartChat: (user: UserSummary) => void;
}

function highlightMatch(text: string, query: string) {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return <>{text.slice(0, idx)}<mark className="bg-yellow-400 text-black rounded px-1">{text.slice(idx, idx + query.length)}</mark>{text.slice(idx + query.length)}</>;
}

const ChatList: React.FC<ChatListProps> = ({ onSelectConversation, selectedConversationId, searchQuery, onStartChat }) => {
  const { data: conversations = [], isLoading } = useGetUserConversationsQuery();
  const [userResults, setUserResults] = useState<UserSummary[]>([]);
  const [userLoading, setUserLoading] = useState(false);

  // Filter and normalize chats
  const filteredChats = useMemo(() => {
    return conversations
      .map((chat: Chat) => {
        const lastMessageObj = getNormalizedLastMessageObj(chat);
        return {
          ...chat,
          lastMessageObj,
          lastMessage: lastMessageObj?.content || '',
          time: lastMessageObj?.createdAt || chat.time || '',
        };
      })
      .filter((chat: Chat) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          chat.name.toLowerCase().includes(q) ||
          (chat.lastMessage && chat.lastMessage.toLowerCase().includes(q))
        );
      });
  }, [conversations, searchQuery]);

  // Backend user search (debounced)
  useEffect(() => {
    let active = true;
    if (!searchQuery.trim()) {
      setUserResults([]);
      setUserLoading(false);
      return;
    }
    setUserLoading(true);
    userApi.searchUsers(searchQuery.trim()).then(users => {
      if (active) setUserResults(users);
    }).finally(() => {
      if (active) setUserLoading(false);
    });
    return () => { active = false; };
  }, [searchQuery]);

  // Users not already in chats
  const chatUserIds = useMemo(() => new Set(conversations.map((c: Chat) => c.otherUser?.id)), [conversations]);
  const newUsers = useMemo(() => {
    return userResults.filter(u => !chatUserIds.has(u.id));
  }, [userResults, chatUserIds]);

  const hasResults = filteredChats.length > 0 || newUsers.length > 0;

  return (
    <div className="h-[92%] flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {isLoading || userLoading ? (
          <div className="p-4 text-center text-sm">Loading...</div>
        ) : !hasResults ? (
          <div className="p-4 text-center text-sm text-[var(--on-surface-variant)]">No results found</div>
        ) : (
          <>
            {/* Chats */}
            {filteredChats.map((chat: Chat) => (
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
                    <span className="font-semibold truncate">{highlightMatch(chat.name, searchQuery)}</span>
                    <span className="text-xs text-[var(--on-surface-variant)]">
                      {chat.time ? new Date(chat.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <div className="text-sm text-[var(--on-surface-variant)] truncate">
                    {highlightMatch(chat.lastMessage, searchQuery)}
                  </div>
                </div>
              </div>
            ))}
            {/* New users from search */}
            {newUsers.length > 0 && (
              <div className="px-4 pt-2 pb-1 text-xs text-[var(--on-surface-variant)]">Users</div>
            )}
            {newUsers.map((user: UserSummary) => (
              <div
                key={user.id}
                className="flex items-center gap-3 px-4 py-3 border-b border-[var(--divider)] bg-[var(--surface)] cursor-pointer hover:bg-[var(--selected)]"
                onClick={() => onStartChat(user)}
              >
                <Image
                  src={user.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name || 'User')}
                  alt={user.name}
                  width={48}
                  height={48}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div className="flex-1 min-w-0">
                  <span className="font-semibold truncate">{highlightMatch(user.name, searchQuery)}</span>
                  <div className="text-xs text-[var(--on-surface-variant)] truncate">{user.username}</div>
                </div>
                <button
                  className="ml-2 px-3 py-1 rounded bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                  onClick={e => { e.stopPropagation(); onStartChat(user); }}
                >
                  Start chat
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default ChatList;
