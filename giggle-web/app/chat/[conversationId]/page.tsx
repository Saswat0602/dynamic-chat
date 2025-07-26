'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import ChatWindow from '@/components/chat/ChatWindow';
import { conversationApi } from '@/api/conversationApi';
import type { Chat } from '@/types/chatDashboardTypes';
import { ArrowLeft } from 'lucide-react';
import { useUI } from '@/hooks/useUI';

const ChatScreen = () => {
  const params = useParams();
  const router = useRouter();
  const { isMobile } = useUI();
  const conversationId = typeof params.conversationId === 'string' ? parseInt(params.conversationId, 10) : null;
  const [chat, setChat] = useState<Chat | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const currentUser = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    if (!conversationId || !currentUser) {
      setError('Invalid conversation');
      setLoading(false);
      return;
    }

    const fetchConversation = async () => {
      try {
        // In a real app, you'd have an API to get conversation details
        // For now, we'll create a basic chat object
        const basicChat: Chat = {
          id: conversationId,
          name: 'Chat',
          avatar: '',
          lastMessage: '',
          time: '',
          unread: 0,
          status: 'offline',
          type: 'personal',
          isGroup: false,
        };

        setChat(basicChat);
      } catch (err) {
        console.error('Error fetching conversation:', err);
        setError('Failed to load conversation');
      } finally {
        setLoading(false);
      }
    };

    fetchConversation();
  }, [conversationId, currentUser]);

  const handleBackClick = () => {
    router.push('/chat');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ backgroundColor: 'var(--background)' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: 'var(--primary)' }}></div>
      </div>
    );
  }

  if (error || !chat) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen" style={{ backgroundColor: 'var(--background)' }}>
        <div className="text-center">
          <div className="text-lg font-semibold mb-2" style={{ color: 'var(--on-surface)' }}>
            {error || 'Conversation not found'}
          </div>
          <button
            onClick={handleBackClick}
            className="px-4 py-2 rounded-lg"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            Back to Chats
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen h-screen" style={{ backgroundColor: 'var(--background)' }}>
      {/* Header for direct chat access */}
      <div className="flex items-center px-4 py-3 border-b"
           style={{ 
             borderColor: 'var(--divider)', 
             backgroundColor: 'var(--surface)' 
           }}>
        <button
          className="p-2 rounded-full mr-2 hover:bg-opacity-10"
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
          onClick={handleBackClick}
          aria-label="Back to chat list"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        
        <div className="flex-1">
          <div className="font-semibold text-lg" style={{ color: 'var(--on-surface)' }}>
            {chat.name}
          </div>
        </div>
      </div>

      {/* Chat Window */}
      <div className="flex-1 min-h-0">
        <ChatWindow chat={chat} hideHeader />
      </div>
    </div>
  );
};

export default ChatScreen;
