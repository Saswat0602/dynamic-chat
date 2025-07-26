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

  // Tick icon logic exactly like React Native
  let tickIcon = null;
  if (isSent) {
    if (message.deliveryStatus?.isRead && message.deliveryStatus.readBy && message.deliveryStatus.readBy.length > 0) {
      // Blue double tick for read messages
      tickIcon = (
        <span className="ml-1 text-xs font-bold" style={{ color: '#0e31e3' }}>
          ✓✓
        </span>
      );
    } else if (message.deliveryStatus?.isDelivered && message.deliveryStatus.deliveredTo && message.deliveryStatus.deliveredTo.length > 0) {
      // Gray double tick for delivered messages
      tickIcon = (
        <span className="ml-1 text-xs font-bold" style={{ color: '#a8a8a8' }}>
          ✓✓
        </span>
      );
    } else {
      // Single gray tick for sent messages
      tickIcon = (
        <span className="ml-1 text-xs font-bold" style={{ color: '#a8a8a8' }}>
          ✓
        </span>
      );
    }
  }

  return (
    <div className={`flex mb-1 ${isSent ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`relative ${isSent ? 'ml-12 sm:ml-16 md:ml-20' : 'mr-12 sm:mr-16 md:mr-20'}`}
        style={{
          maxWidth: '75%',
          minWidth: '60px'
        }}
      >
        <div
          className="px-4 py-2 shadow-sm relative"
          style={{
            backgroundColor: isSent ? 'var(--primary)' : 'var(--surface)',
            color: isSent ? 'var(--on-primary)' : 'var(--on-surface)',
            borderRadius: isSent ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
            border: isSent ? 'none' : '1px solid var(--border)',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.1)',
            wordBreak: 'break-word'
          }}
        >
          {/* Group sender name */}
          {isGroup && !isSent && message.sender && (
            <div 
              className="text-xs font-semibold mb-1"
              style={{ color: 'var(--primary)' }}
            >
              {message.sender.name || message.sender.username || 'User'}
            </div>
          )}
          
          {/* Message content */}
          <div 
            className="pb-4"
            style={{ 
              fontSize: '16px',
              lineHeight: '20px',
              whiteSpace: 'pre-wrap'
            }}
          >
            {message.content || message.text}
          </div>
          
          {/* Time and tick icon */}
          <div
            className="absolute bottom-1 right-2 flex items-center"
            style={{
              fontSize: '11px',
              color: isSent ? 'rgba(255, 255, 255, 0.7)' : 'var(--on-surface-variant)',
              opacity: 0.8
            }}
          >
            <span>
              {message.createdAt ? formatTime(message.createdAt) : ''}
            </span>
            {tickIcon}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageItem;
