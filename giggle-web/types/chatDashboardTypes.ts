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

export interface Chat {
  id: number;
  name: string;
  lastMessage: string;
  lastMessageObj?: any;
  time: string;
  unread: number;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  type: 'personal' | 'group';
  isGroup?: boolean;
  otherUser?: UserSummary;
}
