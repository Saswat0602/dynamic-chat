'use client';

import React, { useRef, useEffect } from 'react';
import Image from 'next/image';

const dummyMessages = [
  { id: 1, sender: 'Alice', text: 'Hey, how are you?', time: '10:31 AM', mine: false },
  { id: 2, sender: 'Me', text: 'I am good! How about you?', time: '10:32 AM', mine: true },
  { id: 3, sender: 'Alice', text: 'Doing well, thanks!', time: '10:33 AM', mine: false },
  { id: 4, sender: 'Me', text: 'Great to hear!', time: '10:34 AM', mine: true },
];

const ChatWindow: React.FC = () => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-[var(--divider)] bg-[var(--surface)] shadow-sm">
        <Image
          src="https://ui-avatars.com/api/?name=Alice"
          alt="Alice"
          width={40}
          height={40}
          className="w-10 h-10 rounded-full object-cover"
        />
        <div className="flex-1 min-w-0">
          <div className="font-semibold truncate">Alice</div>
          <div className="text-xs text-[var(--on-surface-variant)]">Online</div>
        </div>
      </div>
      {/* Message List */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2 bg-[var(--surface-variant)]">
        {dummyMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.mine ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs px-4 py-2 rounded-2xl shadow text-sm ${
                msg.mine
                  ? 'bg-[var(--primary)] text-white rounded-br-none'
                  : 'bg-[var(--surface)] text-[var(--on-surface)] rounded-bl-none'
              }`}
            >
              <div>{msg.text}</div>
              <div className="text-[10px] opacity-70 mt-1 text-right">{msg.time}</div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      {/* Input Box */}
      <div className="p-4 border-t border-[var(--divider)] bg-[var(--surface)] flex items-center gap-2">
        <input
          type="text"
          placeholder="Type a message..."
          className="flex-1 px-4 py-2 rounded-full bg-[var(--input-background)] border border-[var(--border)] focus:outline-none"
          disabled
        />
        <button
          className="px-4 py-2 rounded-full bg-[var(--primary)] text-white font-semibold shadow hover:bg-[var(--primary-variant)] transition-colors"
          disabled
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatWindow; 