import React from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { UserSummary } from '@/types/chatDashboardTypes';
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

  // Get formatted time - only show time, no date
  const getFormattedTime = () => {
    try {
      if (!message.createdAt) return '';
      
      const date = new Date(message.createdAt);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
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
      // Read - Use theme variable for tick color
      return <span className={`ml-1 ${tickSize} font-bold`} style={{ color: 'var(--tick-read, #00bcd4)' }}>✓✓</span>;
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
    <div className={`flex w-full ${isMobile ? 'mb-1' : 'mb-2'} ${isSent ? 'justify-end' : 'justify-start'}`}>
      <div 
        className={`flex ${isSent ? 'justify-end' : 'justify-start'} w-full`}
        style={{ maxWidth: '100%' }}
      >
        <div
          className={`${isMobile ? 'px-3 py-2' : 'px-4 py-2.5'} shadow-sm rounded-2xl relative ${
            isSent 
              ? 'bg-[var(--primary)] text-white rounded-br-sm' 
              : 'bg-[var(--surface)] text-[var(--on-surface)] border border-[var(--border)] rounded-bl-sm'
          }`}
          style={{
            maxWidth: isMobile ? '75%' : '65%',
            minWidth: '60px',
            wordWrap: 'break-word',
            overflowWrap: 'break-word',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Group sender name */}
          {isGroup && !isSent && message.sender && (
            <div className="text-xs font-semibold mb-1 text-[var(--primary)]">
              {message.sender.name || message.sender.username || 'User'}
            </div>
          )}
          {/* Message content and time/tick row */}
          <div style={{width: '100%'}}>
            <div className={`${isMobile ? 'text-sm' : 'text-base'} leading-relaxed break-words w-full`} style={{wordBreak: 'break-word', marginBottom: isMobile ? 2 : 4}}>
              {getMessageContent()}
            </div>
            <div className="flex items-center justify-end w-full gap-1" style={{marginTop: 2}}>
              <span className={`${isMobile ? 'text-[10px]' : 'text-xs'} opacity-70 ${isSent ? 'text-white/90' : 'text-gray-500'}`} style={{maxWidth: '80%', textAlign: 'right', whiteSpace: 'nowrap'}}>
                {getFormattedTime()}
              </span>
              {getTickIcon()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageItem;
