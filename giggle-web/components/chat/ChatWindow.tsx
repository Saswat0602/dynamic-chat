'use client';

import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { conversationApi } from '@/api/conversationApi';
import type { Chat } from '@/types/chatDashboardTypes';

// Define a type for chat messages
interface Message {
  id: number | string;
  content?: string;
  text?: string;
  sender?: {
    id?: number | string;
    name?: string;
    username?: string;
    profilePicture?: string;
  };
  senderId?: number | string;
  mine?: boolean;
  createdAt?: string;
  time?: string;
}

interface ChatWindowProps {
  chat: Chat | null;
  isPendingChat?: boolean;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ chat, isPendingChat }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!chat || isPendingChat) return;
    setLoading(true);
    setError(null);
    conversationApi.getMessages(chat.id)
      .then((data) => {
        setMessages(data.messages || []);
      })
      .catch(() => {
        setError('Failed to load messages');
      })
      .finally(() => setLoading(false));
  }, [chat, isPendingChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!chat) {
    return (
      <div className="flex flex-1 items-center justify-center text-[var(--on-surface-variant)] text-lg">
        Select a chat to start messaging
      </div>
    );
  }

  if (!isPendingChat && loading) {
    return <div className="flex flex-1 items-center justify-center text-sm">Loading messages...</div>;
  }

  if (!isPendingChat && error) {
    return <div className="flex flex-1 items-center justify-center text-red-500 text-sm">{error}</div>;
  }

  // Helper for group chat sender name
  const getSenderName = (msg: Message) => {
    if (!chat.isGroup) return null;
    return msg.sender?.name || msg.sender?.username || 'User';
  };

  // Send message handler
  const handleSend = async () => {
    if (!input.trim()) return;
    setSending(true);
    try {
      let conversationId = chat.id;
      // If pending, create the conversation first
      if (isPendingChat && chat.otherUser) {
        const conv = await conversationApi.createOrGetPersonalConversation(chat.otherUser.id);
        conversationId = conv.id;
        // Optionally: update chat state in parent (not handled here)
      }
      await conversationApi.sendMessage(conversationId, input.trim());
      setInput('');
      // Optionally: refresh messages (not handled here for pending chat)
    } catch (e) {
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Chat Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-[var(--divider)] bg-[var(--surface)] shadow-sm">
        <Image
          src={chat.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(chat.name || 'User')}
          alt={chat.name}
          width={40}
          height={40}
          className="w-10 h-10 rounded-full object-cover"
        />
        <div className="flex-1 min-w-0">
          <div className="font-semibold truncate text-lg">{chat.name}</div>
          <div className="text-xs text-[var(--on-surface-variant)] capitalize">{chat.status}</div>
        </div>
      </div>
      {/* Message List */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-[var(--surface-variant)]">
        {!isPendingChat && messages.map((msg) => {
          const mine = msg.senderId === chat.otherUser?.id || msg.mine;
          return (
            <div
              key={msg.id}
              className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs px-4 py-2 rounded-2xl shadow-md text-sm border
                  ${mine
                    ? 'bg-blue-600 text-white border-blue-700 rounded-br-none'
                    : 'bg-neutral-800 text-neutral-100 border-neutral-700 rounded-bl-none'}
                `}
                style={{ minWidth: 60 }}
              >
                {chat.isGroup && !mine && (
                  <div className="font-semibold text-xs mb-1 text-blue-400">
                    {getSenderName(msg)}
                  </div>
                )}
                <div>{msg.content || msg.text}</div>
                <div className="text-[10px] opacity-70 mt-1 text-right">
                  {msg.time ? msg.time : msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
      {/* Input Box */}
      <div className="p-4 border-t border-[var(--divider)] bg-[var(--surface)] flex items-center gap-2">
        <input
          type="text"
          placeholder="Type a message..."
          className="flex-1 px-4 py-2 rounded-full bg-[var(--input-background)] border border-[var(--border)] focus:outline-none text-[var(--on-surface)]"
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={sending}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleSend(); } }}
        />
        <button
          className="px-4 py-2 rounded-full bg-[var(--primary)] text-white font-semibold shadow hover:bg-[var(--primary-variant)] transition-colors"
          onClick={handleSend}
          disabled={sending || !input.trim()}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatWindow; 