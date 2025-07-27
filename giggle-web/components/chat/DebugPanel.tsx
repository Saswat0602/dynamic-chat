'use client';

import React from 'react';
import { useSocket } from '@/context/SocketContext';

interface DebugPanelProps {
  isVisible: boolean;
  onToggle: () => void;
}

const DebugPanel: React.FC<DebugPanelProps> = ({ isVisible, onToggle }) => {
  const { socket, isConnected, typingUsers } = useSocket();

  if (!isVisible) {
    return (
      <button
        onClick={onToggle}
        className="fixed bottom-4 left-4 z-50 p-2 bg-gray-800 text-white rounded-lg text-xs"
      >
        Debug
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 bg-gray-900 text-white p-4 rounded-lg text-xs max-w-sm">
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-bold">Debug Info</h3>
        <button onClick={onToggle} className="text-gray-400 hover:text-white">
          ✕
        </button>
      </div>
      
      <div className="space-y-2">
        <div>
          <strong>Socket Status:</strong> {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
        </div>
        
        <div>
          <strong>Socket ID:</strong> {socket?.id || 'N/A'}
        </div>
        
        <div>
          <strong>Connected:</strong> {socket?.connected ? 'Yes' : 'No'}
        </div>
        
        <div>
          <strong>Typing Users:</strong> {Object.keys(typingUsers).length}
        </div>
        
        <div>
          <strong>Transport:</strong> {socket?.io?.engine?.transport?.name || 'N/A'}
        </div>
        
        <div>
          <strong>Ready State:</strong> {(socket?.io as unknown as { _readyState?: string })?._readyState || 'N/A'}
        </div>
      </div>
    </div>
  );
};

export default DebugPanel; 