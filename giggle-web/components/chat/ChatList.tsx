import React from 'react';
import Image from 'next/image';

const dummyChats = [
  {
    id: 1,
    name: 'Alice',
    avatar: 'https://ui-avatars.com/api/?name=Alice',
    lastMessage: 'Hey, how are you?',
    time: '10:30 AM',
  },
  {
    id: 2,
    name: 'Bob',
    avatar: 'https://ui-avatars.com/api/?name=Bob',
    lastMessage: 'Let’s catch up later!',
    time: '09:15 AM',
  },
  {
    id: 3,
    name: 'Charlie',
    avatar: 'https://ui-avatars.com/api/?name=Charlie',
    lastMessage: 'Sent the files.',
    time: 'Yesterday',
  },
];

const ChatList: React.FC = () => {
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
        {dummyChats.map((chat) => (
          <div
            key={chat.id}
            className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-[var(--selected)] transition-colors border-b border-[var(--divider)]"
          >
            <Image
              src={chat.avatar}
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
                {chat.lastMessage}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ChatList;
