export interface UserSummary {
  id: number;
  username: string;
  name: string;
  phoneNumber: string;
  profilePicture?: string;
  lastSeen?: string;
  isOnline: boolean;
  bio?: string;
  statusMessage?: string;
}

export interface DeliveryStatus {
  isDelivered: boolean;
  deliveredTo: number[];
  isRead: boolean;
  readBy: number[];
}

export interface LastMessageObj {
  id: number | null;
  content: string;
  createdAt: string | null;
  sender?: UserSummary | null;
  deliveryStatus: DeliveryStatus;
  clientMessageId?: string | null;
}

export interface Chat {
  id: number;
  name: string;
  lastMessage: string;
  lastMessageObj?: LastMessageObj | null;
  time: string;
  unread: number;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  type: 'personal' | 'group';
  isGroup?: boolean;
  otherUser?: UserSummary;
  updatedAt?: string;
}
