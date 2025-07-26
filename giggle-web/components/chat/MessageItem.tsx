import React from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { UserSummary, DeliveryStatus } from '@/types/chatDashboardTypes';
import { formatTime } from '@/utils/chatHelper';

interface MessageItemProps {
  message: {
    id: number | string;
    content?: string;
    text?: string;
    sender?: UserSummary;
    senderId?: number | string;
    mine?: boolean;
    createdAt?: string;
    time?: string;
    deliveryStatus?: DeliveryStatus;
  };
  isGroup?: boolean;
  chat?: { otherUser?: UserSummary };
}

const MessageItem: React.FC<MessageItemProps> = ({ message, isGroup, chat }) => {
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const isSent = message.senderId === currentUser?.id || message.mine;

  // Get message content properly
  const getMessageContent = () => {
    const content = message.content || message.text || '';
    
    // If content is an array, join it
    if (Array.isArray(content)) {
      return content.join('');
    }
    
    // If it's a string, return as is
    if (typeof content === 'string') {
      return content;
    }
    
    // Fallback
    return String(content || '');
  };

  // Check if message has line breaks
  const hasLineBreaks = () => {
    const content = getMessageContent();
    return content.includes('\n');
  };

  // Get formatted time
  const getFormattedTime = () => {
    try {
      return message.createdAt ? formatTime(message.createdAt) : '';
    } catch (error) {
      console.error('Error formatting time:', error);
      return '';
    }
  };

  // Tick icon logic
  const getTickIcon = () => {
    if (!isSent) return null;

    if (message.deliveryStatus?.isRead && message.deliveryStatus.readBy && message.deliveryStatus.readBy.length > 0) {
      return <span className="ml-1 text-xs font-bold text-blue-600 opacity-90">✓✓</span>;
    } else if (message.deliveryStatus?.isDelivered && message.deliveryStatus.deliveredTo && message.deliveryStatus.deliveredTo.length > 0) {
      return <span className="ml-1 text-xs font-bold text-gray-400 opacity-80">✓✓</span>;
    } else {
      return <span className="ml-1 text-xs font-bold text-gray-400 opacity-80">✓</span>;
    }
  };

  return (
    <div className={`flex mb-2 ${isSent ? 'justify-end' : 'justify-start'}`}>
      <div className={`relative ${isSent ? 'ml-4 sm:ml-8 md:ml-12' : 'mr-4 sm:mr-8 md:mr-12'}`}>
        <div
          className={`px-3 py-2 shadow-sm relative rounded-2xl max-w-[85%] min-w-[80px] ${
            isSent 
              ? 'bg-[var(--primary)] text-white rounded-br-md' 
              : 'bg-[var(--surface)] text-[var(--on-surface)] border border-[var(--border)] rounded-bl-md'
          }`}
        >
          {/* Group sender name */}
          {isGroup && !isSent && message.sender && (
            <div className="text-xs font-semibold mb-1 text-[var(--primary)]">
              {message.sender.name || message.sender.username || 'User'}
            </div>
          )}
          
          {/* Message content with proper spacing */}
          <div className={`pr-16 pb-4 text-base leading-5 ${hasLineBreaks() ? 'whitespace-pre-wrap' : 'whitespace-nowrap'}`}>
            {getMessageContent()}
          </div>
          
          {/* Time and tick icon positioned at bottom */}
          <div className="absolute bottom-2 right-2 flex items-center text-xs opacity-80">
            <span className={`mr-1 ${isSent ? 'text-white' : 'text-gray-500'}`}>
              {getFormattedTime()}
            </span>
            {getTickIcon()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageItem;
