export interface Message {
  id: number | string;
  content: string;
  senderId: number;
  conversationId: number;
  createdAt: string;
  type: string;
  sender?: any;
  deliveryStatus?: {
    isDelivered: boolean;
    deliveredTo: number[];
    isRead: boolean;
    readBy: number[];
    myStatus?: any;
  };
  clientMessageId?: string;
  tempId?: number; // For optimistic messages with string IDs
  showDateHeader?: boolean; // Added by processMessagesWithDates
  dateHeaderText?: string; // Added by processMessagesWithDates
}

export interface MessageWithDate extends Message {
  showDateHeader?: boolean;
  dateHeaderText?: string;
}

export interface UserDetails {
  id: string | number;
  name: string;
  phoneNumber: string;
  profilePicture: string;
  username: string;
  isOnline: boolean;
  lastSeen: string;
  about: string;
}

export interface ChatState {
  conversation?: any | null;
  messages: Message[];
  hasMore?: boolean;
  nextCursor?: number;
  loadingMore?: boolean;
  initialLoading?: boolean;
  showFloatingDate?: boolean;
  floatingDateText?: string;
  currentVisibleDate?: string;
  error?: string | null;
}

export interface UIState {
  message: string;
  modals: {
    emoji: boolean;
    options: boolean;
    menu: boolean;
    userDetails: boolean;
  };
}

export interface ChatHeaderProps {
  userDetails: UserDetails;
  setIsUserDetailsVisible: (visible: boolean) => void;
  setIsOptionsMenuVisible: (visible: boolean) => void;
}

export interface ProfilePictureViewerProps {
  isVisible: boolean;
  onClose: () => void;
  imageUri?: string;
  userName: string;
  showDownload?: boolean;
}
