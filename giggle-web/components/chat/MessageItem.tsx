import React from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { UserSummary, DeliveryStatus } from '@/types/chatDashboardTypes';
import type { Message } from '@/types/chatScreenTypes';
import { formatTime } from '@/utils/chatHelper';
import { useUI } from '@/hooks/useUI';

interface MessageItemProps {
  message: Message & {
    text?: string;
    mine?: boolean;
    time?: string;
  };
  isGroup?: boolean;
  chat?: { otherUser?: UserSummary };
}

const MessageItem: React.FC<MessageItemProps> = ({ message, isGroup }) => {
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const isSent = message.senderId === currentUser?.id || message.mine;
  const { isMobile } = useUI();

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

  // Tick icon logic - improved to match React Native version
  const getTickIcon = () => {
    if (!isSent) return null;

    const tickSize = isMobile ? 'text-[10px]' : 'text-xs';
    const deliveryStatus = message.deliveryStatus;

    // Handle optimistic messages (temporary messages with string IDs)
    const isOptimistic = typeof message.id === 'string';
    
    if (isOptimistic) {
      // Optimistic message - show single gray tick
      return <span className={`ml-1 ${tickSize} font-bold text-gray-400 opacity-70`}>✓</span>;
    }

    if (deliveryStatus?.isRead && deliveryStatus.readBy && deliveryStatus.readBy.length > 0) {
      // Read - Bright blue double tick
      return <span className={`ml-1 ${tickSize} font-bold text-blue-500 opacity-100`}>✓✓</span>;
    } else if (deliveryStatus?.isDelivered && deliveryStatus.deliveredTo && deliveryStatus.deliveredTo.length > 0) {
      // Delivered - Light gray double tick
      return <span className={`ml-1 ${tickSize} font-bold text-gray-300 opacity-90`}>✓✓</span>;
    } else if (!isOptimistic) {
      // Sent but not delivered - single gray tick
      return <span className={`ml-1 ${tickSize} font-bold text-gray-300 opacity-90`}>✓</span>;
    }

    return null;
  };

  return (
    <div className={`flex ${isMobile ? 'mb-1' : 'mb-2'} ${isSent ? 'justify-end' : 'justify-start'}`}>
      <div className={`relative ${isSent ? 'ml-4 sm:ml-8 md:ml-12' : 'mr-4 sm:mr-8 md:mr-12'}`}>
        <div
          className={`${isMobile ? 'px-2 py-1.5' : 'px-3 py-2'} shadow-sm relative rounded-2xl max-w-[85%] min-w-[80px] ${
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
          <div className={`${isMobile ? 'pr-12 pb-2' : 'pr-16 pb-4'} ${isMobile ? 'text-sm' : 'text-base'} leading-5 ${hasLineBreaks() ? 'whitespace-pre-wrap' : 'whitespace-nowrap'}`}>
            {getMessageContent()}
          </div>
          
          {/* Time and tick icon positioned at bottom */}
          <div className={`absolute ${isMobile ? 'bottom-1 right-1.5' : 'bottom-2 right-2'} flex items-center ${isMobile ? 'text-[10px]' : 'text-xs'} opacity-80`}>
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
