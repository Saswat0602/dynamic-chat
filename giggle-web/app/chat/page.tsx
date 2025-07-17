import React from 'react';
import Sidebar from '@/components/sidebar/Sidebar';
import ChatList from '@/components/chat/ChatList';
import ChatWindow from '@/components/chat/ChatWindow';

const ChatDashboardScreen = () => {
  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar />
      <main className="flex flex-1">
        {/* Chat List */}
        <section className="w-[350px] border-r border-[var(--divider)] bg-[var(--surface)] hidden md:block">
          <ChatList />
        </section>
        {/* Chat Window */}
        <section className="flex-1 bg-[var(--surface-variant)] flex flex-col">
          <ChatWindow />
        </section>
      </main>
    </div>
  );
};

export default ChatDashboardScreen;
