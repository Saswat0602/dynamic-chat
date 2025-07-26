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

  let tickIcon = null;
  if (isSent) {
    if (message.deliveryStatus?.isRead && message.deliveryStatus.readBy && message.deliveryStatus.readBy.length > 0) {
      tickIcon = (
        <span style={{ color: '#0e31e3', fontSize: 13, marginLeft: 4, opacity: 0.9 }}>✓✓</span>
      );
    } else if (message.deliveryStatus?.isDelivered && message.deliveryStatus.deliveredTo && message.deliveryStatus.deliveredTo.length > 0) {
      tickIcon = (
        <span style={{ color: '#a8a8a8', fontSize: 13, marginLeft: 4, opacity: 0.8 }}>✓✓</span>
      );
    } else {
      tickIcon = (
        <span style={{ color: '#a8a8a8', fontSize: 13, marginLeft: 4, opacity: 0.8 }}>✓</span>
      );
    }
  }

  return (
    <div className={`flex ${isSent ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-xs px-4 py-2 rounded-2xl shadow-md text-sm border relative
          ${isSent
            ? 'rounded-br-none'
            : 'rounded-bl-none'}
        `}
        style={{ 
          minWidth: 60,
          backgroundColor: isSent ? 'var(--primary)' : 'var(--surface)',
          color: isSent ? 'var(--on-primary)' : 'var(--on-surface)',
          borderColor: isSent ? 'var(--primary-variant)' : 'var(--border)'
        }}
      >
        {isGroup && !isSent && message.sender && (
          <div className="font-semibold text-xs mb-1" style={{ color: 'var(--primary)' }}>
            {message.sender.name || message.sender.username || 'User'}
          </div>
        )}
        <div>{message.content || message.text}</div>
        <div className="text-[10px] mt-1 text-right flex items-center justify-end" style={{ opacity: 0.7 }}>
          {message.createdAt ? formatTime(message.createdAt) : ''}
          {isSent && tickIcon}
        </div>
      </div>
    </div>
  );
};

export default MessageItem;
