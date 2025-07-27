import React, { useMemo, useEffect, useState } from 'react';
import Image from 'next/image';
import { useGetUserConversationsQuery } from '@/redux/slices/conversationsApi';
import type { Chat, UserSummary } from '@/types/chatDashboardTypes';
import { getNormalizedLastMessageObj, formatTime } from '@/utils/chatHelper';
import { userApi } from '@/api/userApi';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import { useGlobalContext } from '@/context/GlobalContext';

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
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const { chatStatuses } = useGlobalContext();

  // Filter and normalize chats
  const filteredChats = useMemo(() => {
    return conversations
      .map((chat: Chat) => {
        const lastMessageObj = getNormalizedLastMessageObj(chat) as import('@/types/chatDashboardTypes').LastMessageObj | null;
        return {
          ...chat,
          lastMessageObj,
          lastMessage: lastMessageObj?.content || '',
          time: lastMessageObj?.createdAt || chat.time || chat.updatedAt || '',
        };
      })
      .filter((chat) => {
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
      if (active) {
        const validUsers = Array.isArray(users) ? users : [];
        setUserResults(validUsers);
      }
    }).catch(error => {
      console.error('Search error:', error);
      if (active) {
        setUserResults([]);
      }
    }).finally(() => {
      if (active) {
        setUserLoading(false);
      }
    });
    
    return () => { active = false; };
  }, [searchQuery]);

  // Users not already in chats
  const chatUserIds = useMemo(() => new Set(conversations.map((c: Chat) => c.otherUser?.id)), [conversations]);
  const newUsers = useMemo(() => {
    const validUsers = userResults.filter(u => u && u.id);
    const usersNotInChats = validUsers.filter(u => !chatUserIds.has(u.id));
    return usersNotInChats;
  }, [userResults, chatUserIds]);

  // When searching, we want to show both filtered chats AND new users
  const hasResults = (searchQuery.trim() && (filteredChats.length > 0 || newUsers.length > 0)) || 
                     (!searchQuery.trim() && conversations.length > 0);

  return (
    <div className="h-[92%] flex flex-col">
      <div className="flex-1 overflow-y-auto">
        {isLoading || userLoading ? (
          <div className="p-4 text-center text-sm">Loading...</div>
        ) : searchQuery.trim() && !hasResults ? (
          <div className="p-4 text-center text-sm text-[var(--on-surface-variant)]">No results found</div>
        ) : !searchQuery.trim() && conversations.length === 0 ? (
          <div className="p-4 text-center text-sm text-[var(--on-surface-variant)]">No conversations yet</div>
        ) : (
          <>
            {/* Chats */}
            {filteredChats.map((chat) => {
              // Tick logic
              let tickIcon = null;
              if (chat.lastMessageObj && chat.lastMessageObj.sender && currentUser && chat.lastMessageObj.sender.id === currentUser.id) {
                const deliveryStatus = chat.lastMessageObj.deliveryStatus;
                if (deliveryStatus?.isRead && deliveryStatus.readBy?.length) {
                  tickIcon = <span style={{ color: '#0e31e3', fontSize: 14, marginRight: 4, opacity: 0.9 }}>✓✓</span>; // blue double
                } else if (deliveryStatus?.isDelivered && deliveryStatus.deliveredTo?.length) {
                  tickIcon = <span style={{ color: '#a8a8a8', fontSize: 14, marginRight: 4, opacity: 0.8 }}>✓✓</span>; // gray double
                } else {
                  tickIcon = <span style={{ color: '#a8a8a8', fontSize: 14, marginRight: 4, opacity: 0.8 }}>✓</span>; // single
                }
              }
              // Determine online status for personal chats
              let isOnline = false;
              if (!chat.isGroup && chat.otherUser) {
                isOnline = !!chatStatuses?.[String(chat.otherUser.id)]?.isOnline;
              }

              return (
                <div
                  key={chat.id}
                  className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-b`}
                  style={{
                    backgroundColor: selectedConversationId === chat.id ? 'var(--selected)' : 'transparent',
                    borderColor: 'var(--divider)'
                  }}
                  onMouseEnter={(e) => {
                    if (selectedConversationId !== chat.id) {
                      e.currentTarget.style.backgroundColor = 'var(--surface-variant)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedConversationId !== chat.id) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                  onClick={() => onSelectConversation(chat)}
                >
                  <div className="relative">
                    <Image
                      src={chat.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(chat.name || 'User')}
                      alt={chat.name}
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    {isOnline && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold truncate" style={{ color: 'var(--on-surface)' }}>
                        {highlightMatch(chat.name, searchQuery)}
                      </span>
                      <span className="text-xs" style={{ color: 'var(--on-surface-variant)' }}>
                        {chat.time ? formatTime(chat.time) : ''}
                      </span>
                    </div>
                    <div className="text-sm truncate flex items-center" style={{ color: 'var(--on-surface-variant)' }}>
                      {tickIcon}
                      {chat.lastMessage ? highlightMatch(chat.lastMessage, searchQuery) : 'No messages yet'}
                    </div>
                  </div>
                </div>
              );
            })}
            {/* New users from search */}
            {newUsers.length > 0 && (
              <div className="px-4 pt-2 pb-1 text-xs" style={{ color: 'var(--on-surface-variant)' }}>Users</div>
            )}
            {newUsers.map((user: UserSummary) => {
              // Determine online status for new users
              const isOnline = !!chatStatuses?.[String(user.id)]?.isOnline;
              
              return (
                <div
                  key={user.id}
                  className="flex items-center gap-3 px-4 py-3 border-b cursor-pointer transition-colors"
                  style={{ 
                    borderColor: 'var(--divider)',
                    backgroundColor: 'var(--surface)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--selected)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--surface)';
                  }}
                  onClick={() => onStartChat(user)}
                >
                  <div className="relative">
                    <Image
                      src={user.profilePicture || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(user.name || 'User')}
                      alt={user.name}
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    {isOnline && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>
                <div className="flex-1 min-w-0">
                  <span className="font-semibold truncate" style={{ color: 'var(--on-surface)' }}>
                    {highlightMatch(user.name, searchQuery)}
                  </span>
                  <div className="text-xs truncate" style={{ color: 'var(--on-surface-variant)' }}>
                    {user.username}
                  </div>
                </div>
                <button
                  className="ml-2 px-3 py-1 rounded text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--on-primary)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--primary-variant)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--primary)';
                  }}
                  onClick={e => { e.stopPropagation(); onStartChat(user); }}
                >
                  Start chat
                </button>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
};

export default ChatList;
