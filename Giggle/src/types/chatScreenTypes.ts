import { Animated } from "react-native";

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
  conversation: any | null;
  messages: Message[];
  hasMore: boolean;
  nextCursor?: string;
  loadingMore: boolean;
  initialLoading: boolean;
  showFloatingDate: boolean;
  floatingDateText: string;
  currentVisibleDate: string;
  error: string | null;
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
    navigation: {
        goBack: () => void;
    };
    userDetails: UserDetails;
    fadeAnim: Animated.Value,
    slideAnim: Animated.Value,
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
