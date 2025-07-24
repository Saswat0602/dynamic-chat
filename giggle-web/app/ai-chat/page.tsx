'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Bot, ArrowLeft } from 'lucide-react';
import Sidebar from '@/components/common/Sidebar';
import { useRouter } from 'next/navigation';
import { sendMessageToAI } from '@/api/aiChatApi';
import { formatAIResponse } from '@/utils/chatHelper';
import useMediaQuery from '@/hooks/useMediaQuery';

// Define a type for AI chat messages
interface AIMessage {
  id: number;
  sender: string;
  text: string;
  time: string;
  mine: boolean;
}

const initialMessages: AIMessage[] = [];

const MAX_PREVIEW_LENGTH = 350; // Adjust as needed

const AIChatPage: React.FC = () => {
  const [messages, setMessages] = useState<AIMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [expandedIds, setExpandedIds] = useState<number[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { id: messages.length + 1, sender: 'Me', text: trimmed, time, mine: true };
    setMessages((msgs) => [...msgs, userMsg]);
    setInput('');
    setLoading(true);
    try {
      // Prepare last 3-4 messages as context
      const history = messages.slice(-4).map(msg => ({
        role: msg.mine ? 'user' : 'assistant',
        content: msg.text,
      }));
      // Add the current message as the latest user message
      const aiRes = await sendMessageToAI(trimmed, history);
      const aiMsg = {
        id: userMsg.id + 1,
        sender: 'AI',
        text: aiRes.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mine: false,
      };
      setMessages((msgs) => [...msgs, aiMsg]);
    } catch {
      setMessages((msgs) => [
        ...msgs,
        {
          id: userMsg.id + 1,
          sender: 'AI',
          text: 'Sorry, there was an error contacting the AI.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mine: false,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="flex min-h-screen bg-[var(--background)] overflow-x-hidden">
      {/* Back button for mobile */}
      {!isDesktop && (
        <button
          className="fixed top-4 left-4 z-50 md:hidden bg-[var(--surface)] p-2 rounded-full shadow-lg"
          onClick={() => router.push('/chat')}
          aria-label="Back to chat"
        >
          <ArrowLeft className="w-6 h-6 text-[var(--primary)]" />
        </button>
      )}
      {isDesktop && <Sidebar mobileOpen={false} setMobileOpen={() => { }} />}
      <main className="flex flex-1 w-full md:ml-0">
        <section className="flex-1 bg-[var(--surface-variant)] flex flex-col h-screen">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-4 border-b border-[var(--divider)] bg-[var(--surface)] shadow-sm">
            {/* Back arrow for mobile, inside header */}
            {!isDesktop && (
              <button
                className="mr-2 p-2 rounded-full hover:bg-[var(--selected)]"
                onClick={() => router.push('/chat')}
                aria-label="Back to chat"
              >
                <ArrowLeft className="w-6 h-6 text-[var(--primary)]" />
              </button>
            )}
            <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate">Chat with AI</div>
              <div className="text-xs text-[var(--on-surface-variant)]">Powered by Perplexity</div>
            </div>
          </div>
          {/* Message List */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2 bg-[var(--surface-variant)]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.mine ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs px-4 py-2 rounded-2xl shadow text-sm ${msg.mine
                      ? 'bg-[var(--primary)] text-white rounded-br-none'
                      : 'bg-green-50 dark:bg-green-900 text-green-900 dark:text-green-100 border border-green-200 dark:border-green-800 rounded-bl-none'
                    }`}
                >
                  {msg.mine ? (
                    <div>{msg.text}</div>
                  ) : (
                    <>
                      {msg.text.length > MAX_PREVIEW_LENGTH ? (
                        expandedIds.includes(msg.id) ? (
                          <>
                            <div dangerouslySetInnerHTML={{ __html: formatAIResponse(msg.text) }} />
                            <button
                              className="mt-2 text-xs text-green-700 dark:text-green-300 underline hover:opacity-80"
                              onClick={() => setExpandedIds(ids => ids.filter(id => id !== msg.id))}
                            >
                              View less
                            </button>
                          </>
                        ) : (
                          <>
                            <div dangerouslySetInnerHTML={{ __html: formatAIResponse(msg.text.slice(0, MAX_PREVIEW_LENGTH)) + '...' }} />
                            <button
                              className="mt-2 text-xs text-green-700 dark:text-green-300 underline hover:opacity-80"
                              onClick={() => setExpandedIds(ids => [...ids, msg.id])}
                            >
                              View more
                            </button>
                          </>
                        )
                      ) : (
                        <div dangerouslySetInnerHTML={{ __html: formatAIResponse(msg.text) }} />
                      )}
                    </>
                  )}
                  <div className="text-[10px] opacity-70 mt-1 text-right">{msg.time}</div>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="max-w-xs px-4 py-2 rounded-2xl shadow text-sm bg-green-50 dark:bg-green-900 text-green-900 dark:text-green-100 border border-green-200 dark:border-green-800 rounded-bl-none opacity-70 italic">
                  AI is typing...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          {/* Input Box */}
          <div className="p-4 border-t border-[var(--divider)] bg-[var(--surface)] flex items-center gap-2">
            <input
              type="text"
              placeholder="Type your message to AI..."
              className="flex-1 px-4 py-2 rounded-full bg-[var(--input-background)] border border-[var(--border)] focus:outline-none"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              autoFocus
              disabled={loading}
            />
            <button
              className="px-4 py-2 rounded-full bg-[var(--primary)] text-white font-semibold shadow hover:bg-[var(--primary-variant)] transition-colors"
              onClick={handleSend}
              disabled={!input.trim() || loading}
            >
              Send
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default AIChatPage;
