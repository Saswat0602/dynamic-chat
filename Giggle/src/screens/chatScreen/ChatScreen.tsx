import React, { 
  useState, 
  useRef, 
  useCallback, 
  useMemo, 
  useEffect,
  memo,
  startTransition
} from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Animated,
  ActivityIndicator,
  InteractionManager,
  Alert,
  AppState
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../../utils/themeHelper';
import { useNavigation, useRoute } from '@react-navigation/native';
import EmojiPicker from './components/EmojiPicker';
import OptionsModal from './components/OptionsModal';
import OptionsMenuModal from './components/OptionsMenuModal';
import UserDetailsModal from './components/UserDetailsModal';
import { createStyles } from './ChactScreen.style';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/Appnavigator';
import ChatHeader from './components/ChatHeader';
import { conversationApi } from '../../api/conversationApi';
import { useSocket } from '../../context/SocketContext';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import MessageItem from './components/MessageItem';
import { formatDateForHeader, processMessagesWithDates } from './chatHelperFunction';
import { DateHeader, FloatingDateIndicator } from './components/DateComponents';
import ChatSkeleton from '../../components/loaders/ChatSkeleton';
import ChatBottomItem from './components/ChatBottom';
import { useGlobalContext } from '../../context/GlobalContext';
import {
  MessageManager,
  StatusBatchProcessor,
  throttle,
  LRUCache,
  MemoryMonitor,
  PerformanceTimer,
  ConnectionManager,
  arrayUtils
} from "../../utils/chat/ChatPerformanceUtils";

// ===============================
// TYPES & INTERFACES
// ===============================

interface Message {
  id: number;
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
}

interface MessageWithDate extends Message {
  showDateHeader?: boolean;
  dateHeaderText?: string;
}

interface UserDetails {
  id: string | number;
  name: string;
  phoneNumber: string;
  profilePicture: string;
  username: string;
  isOnline: boolean;
  lastSeen: string;
  about: string;
}

interface ChatState {
  conversation: any | null;
  messages: Message[];
  hasMore: boolean;
  nextCursor: number | null;
  loadingMore: boolean;
  initialLoading: boolean;
  showFloatingDate: boolean;
  floatingDateText: string;
  currentVisibleDate: string;
  error: string | null;
}

interface UIState {
  message: string;
  modals: {
    emoji: boolean;
    options: boolean;
    menu: boolean;
    userDetails: boolean;
  };
}

type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

// ===============================
// ENTERPRISE CHAT MANAGER
// ===============================

class EnterpriseChatManager {
  private messageManager: MessageManager;
  private statusProcessor: StatusBatchProcessor;
  private connectionManager: ConnectionManager;
  private memoryMonitor: MemoryMonitor;
  private deliveredSet = new Set<number>();
  private readSet = new Set<number>();
  private scrollCache = new LRUCache<string, any>(50);
  private isDestroyed = false;

  constructor(
    private socket: any,
    private conversationId: number,
    private currentUserId: number,
    private onStateUpdate: (updates: Partial<ChatState>) => void
  ) {
    this.messageManager = new MessageManager();
    this.memoryMonitor = MemoryMonitor.getInstance();
    
    // Initialize status processor with optimized batching
    this.statusProcessor = new StatusBatchProcessor(
      this.handleStatusBatch.bind(this),
      15, // Smaller batch size for faster responsiveness
      300  // Shorter wait time
    );

    // Initialize connection manager
    this.connectionManager = new ConnectionManager(
      this.handleConnect.bind(this),
      this.handleDisconnect.bind(this),
      this.handleReconnect.bind(this)
    );

    this.setupSocketListeners();
    this.initializeChat();
  }

  private setupSocketListeners(): void {
    if (!this.socket || this.isDestroyed) return;

    // Single event listener with event delegation
    const eventHandlers = {
      newMessage: (message: Message) => {
        console.log('[Frontend] Received newMessage event:', message);
        this.handleNewMessage(message);
      },
      messageDelivered: (data: any) => {
        console.log('[Frontend] Received messageDelivered event:', data);
        this.handleMessageDelivered(data);
      },
      messageRead: (data: any) => {
        console.log('[Frontend] Received messageRead event:', data);
        this.handleMessageRead(data);
      },
      userOnline: this.handleUserOnline.bind(this),
      userOffline: this.handleUserOffline.bind(this),
      connect: this.connectionManager.handleConnect.bind(this.connectionManager),
      disconnect: this.connectionManager.handleDisconnect.bind(this.connectionManager),
      reconnect: this.connectionManager.handleReconnect.bind(this.connectionManager)
    };

    // Batch register all listeners
    Object.entries(eventHandlers).forEach(([event, handler]) => {
      this.socket.on(event, handler);
    });

    // Join conversation
    this.socket.emit('joinConversation', { conversationId: this.conversationId });
  }

  private async initializeChat(): Promise<void> {
    try {
      const timer = new PerformanceTimer('Chat Initialization');
      
      const { messages, hasMore, nextCursor } = await conversationApi.getMessages(this.conversationId);
      
      // Use InteractionManager for non-blocking updates
      InteractionManager.runAfterInteractions(() => {
        startTransition(() => {
          this.messageManager.addMessages(messages.reverse());
          this.onStateUpdate({
            messages: [...this.messageManager.getMessages()],
            hasMore,
            nextCursor,
            initialLoading: false
          });
        });
      });
      
      timer.end();
      this.memoryMonitor.measure('Initial Load Complete');
    } catch (error) {
      console.error('Chat initialization failed:', error);
      this.onStateUpdate({ 
        initialLoading: false, 
        error: 'Failed to load chat history' 
      });
    }
  }

  // Event Handlers with minimal overhead
  private handleNewMessage = (message: Message): void => {
    if (this.isDestroyed) return;
    
    // Non-blocking message addition
    setTimeout(() => {
      startTransition(() => {
        this.messageManager.addMessages([message]);
        this.onStateUpdate({
          messages: [...this.messageManager.getMessages()]
        });
      });
    }, 0);
  };

  private handleMessageDelivered = (data: { messageId: number; userId: number; deliveredAt: string }) => {
    if (this.isDestroyed) return;
    const msg = this.messageManager.findMessage(data.messageId);
    if (msg) {
      // Only update if this is a message sent by me
      if (msg.senderId === this.currentUserId) {
        const deliveredTo = msg.deliveryStatus?.deliveredTo || [];
        const readBy = msg.deliveryStatus?.readBy || [];
        const isRead = msg.deliveryStatus?.isRead ?? false;
        const myStatus = msg.deliveryStatus?.myStatus;
        // Add the userId if not already present
        const newDeliveredTo = deliveredTo.includes(data.userId)
          ? deliveredTo
          : [...deliveredTo, data.userId];
        this.messageManager.updateMessage(data.messageId, {
          deliveryStatus: {
            isDelivered: true,
            deliveredTo: newDeliveredTo,
            isRead,
            readBy,
            myStatus
          }
        });
        startTransition(() => {
          this.onStateUpdate({
            messages: [...this.messageManager.getMessages()]
          });
        });
      }
    } else {
      // Optionally, log or fetch the message if not found
      console.warn('Message not found for delivery update:', data.messageId);
    }
  }

  private handleMessageRead = (data: { messageId: number; userId: number; readAt: string }): void => {
    if (this.isDestroyed) return;
    
    const message = this.messageManager.findMessage(data.messageId);
    if (message) {
      const prevReadBy = message.deliveryStatus?.readBy ?? [];
      this.messageManager.updateMessage(data.messageId, {
        deliveryStatus: {
          isDelivered: message.deliveryStatus?.isDelivered ?? false,
          deliveredTo: message.deliveryStatus?.deliveredTo ?? [],
          isRead: true,
          readBy: arrayUtils.uniqBy([...prevReadBy, data.userId], id => id),
          myStatus: message.deliveryStatus?.myStatus
        }
      });
      const updatedMsg = this.messageManager.findMessage(data.messageId);
      console.log('[handleMessageRead] messageId:', data.messageId, 'readBy:', updatedMsg?.deliveryStatus?.readBy);
      startTransition(() => {
        this.onStateUpdate({
          messages: [...this.messageManager.getMessages()]
        });
      });
    }
  };

  private handleUserOnline = (data: { userId: number }): void => {
    // Handle user online status
  };

  private handleUserOffline = (data: { userId: number; lastSeen: string }): void => {
    // Handle user offline status
  };

  private handleConnect = (): void => {
    console.log('Chat connected');
  };

  private handleDisconnect = (): void => {
    console.log('Chat disconnected');
  };

  private handleReconnect = (): void => {
    console.log('Chat reconnected');
    // Rejoin conversation
    if (this.socket && this.conversationId) {
      this.socket.emit('joinConversation', { conversationId: this.conversationId });
    }
  };

  private handleStatusBatch = (deliveries: number[], reads: number[]): void => {
    if (this.isDestroyed || !this.socket) return;

    if (deliveries.length > 0) {
      this.socket.emit('batchMessageDelivered', {
        messageIds: deliveries,
        conversationId: this.conversationId
      });
    }

    if (reads.length > 0) {
      this.socket.emit('batchMessageRead', {
        messageIds: reads,
        conversationId: this.conversationId
      });
    }
  };

  // Public methods
  public emitDeliveryStatus(messageId: number): void {
    if (!this.deliveredSet.has(messageId)) {
      console.log('[Frontend] Emitting messageDelivered for', messageId);
      this.statusProcessor.addDelivery(messageId);
      this.deliveredSet.add(messageId);
    }
  }

  public emitReadStatus(messageId: number): void {
    if (!this.readSet.has(messageId)) {
      console.log('[Frontend] Emitting messageRead for', messageId);
      this.statusProcessor.addRead(messageId);
      this.readSet.add(messageId);
    }
  }

  public async loadMoreMessages(): Promise<{ success: boolean; error?: string }> {
    if (this.isDestroyed) return { success: false, error: 'Manager destroyed' };
    
    try {
      const { messages, hasMore, nextCursor } = await conversationApi.getMessages(
        this.conversationId, 
        this.messageManager.getCount()
      );

      InteractionManager.runAfterInteractions(() => {
        startTransition(() => {
          this.messageManager.addMessages(messages.reverse());
          this.onStateUpdate({
            messages: [...this.messageManager.getMessages()],
            hasMore,
            nextCursor,
            loadingMore: false
          });
        });
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to load more messages:', error);
      return { success: false, error: 'Failed to load messages' };
    }
  }

  public async sendMessage(content: string, messageType: string = 'TEXT'): Promise<boolean> {
    if (this.isDestroyed || !content.trim()) return false;

    try {
      if (this.socket) {
        console.log('[Chat] Emitting sendMessage:', {
          conversationId: this.conversationId,
          senderId: this.currentUserId,
          content: content.trim(),
          messageType,
        });
        this.socket.emit('sendMessage', {
          conversationId: this.conversationId,
          senderId: this.currentUserId,
          content: content.trim(),
          messageType,
        });
        return true;
      } else {
        console.warn('[Chat] No socket available, falling back to REST API');
        const sentMsg = await conversationApi.sendMessage(
          this.conversationId, 
          content.trim(), 
          messageType
        );
        startTransition(() => {
          this.messageManager.addMessages([sentMsg]);
          this.onStateUpdate({
            messages: [...this.messageManager.getMessages()]
          });
        });
        return true;
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      return false;
    }
  }

  public getProcessedMessages(messages?: Message[]): MessageWithDate[] {
    const msgs = messages || this.messageManager.getMessages();
    return processMessagesWithDates(msgs);
  }

  public processMessageStatuses(): void {
    if (this.isDestroyed) return;

    // Only process recent messages for performance
    const recentMessages = this.messageManager.getRecentMessages(50);

    recentMessages.forEach(msg => {
      if (msg.senderId !== this.currentUserId) {
        const deliveredTo = msg.deliveryStatus?.deliveredTo || [];
        const readBy = msg.deliveryStatus?.readBy || [];
        const isDelivered = msg.deliveryStatus?.isDelivered ?? false;
        const isRead = msg.deliveryStatus?.isRead ?? false;
        const myStatus = msg.deliveryStatus?.myStatus;
        // Only emit delivered if not already delivered or read
        if (!deliveredTo.includes(this.currentUserId) && !readBy.includes(this.currentUserId)) {
          console.log('[Frontend] Will emit delivered for', msg.id);
          this.emitDeliveryStatus(msg.id);
          // Optimistically update local state
          this.messageManager.updateMessage(msg.id, {
            deliveryStatus: {
              isDelivered: true,
              deliveredTo: [...deliveredTo, this.currentUserId],
              isRead,
              readBy,
              myStatus
            }
          });
        }
        // Only emit read if not already read
        if (!readBy.includes(this.currentUserId)) {
          console.log('[Frontend] Will emit read for', msg.id);
          this.emitReadStatus(msg.id);
          // Optimistically update local state
          this.messageManager.updateMessage(msg.id, {
            deliveryStatus: {
              isDelivered,
              deliveredTo,
              isRead: true,
              readBy: [...readBy, this.currentUserId],
              myStatus
            }
          });
        }
      }
    });
  }

  public getMemoryStats(): any {
    return {
      messages: this.messageManager.getMemoryStats(),
      cache: { size: this.scrollCache.size() },
      memory: this.memoryMonitor.getStats()
    };
  }

  public destroy(): void {
    if (this.isDestroyed) return;
    
    this.isDestroyed = true;
    
    // Cleanup socket listeners
    if (this.socket) {
      const events = ['newMessage', 'messageDelivered', 'messageRead', 'userOnline', 'userOffline', 'connect', 'disconnect', 'reconnect'];
      events.forEach(event => this.socket.off(event));
      this.socket.emit('leaveConversation', { conversationId: this.conversationId });
    }
    
    // Cleanup resources
    this.statusProcessor.destroy();
    this.connectionManager.destroy();
    this.messageManager.clear();
    this.scrollCache.clear();
    this.deliveredSet.clear();
    this.readSet.clear();
  }

  public flushStatusProcessor(): void {
    this.statusProcessor.flush();
  }
}

// ===============================
// CUSTOM HOOKS
// ===============================

const useChatUserStatus = (userDetails: UserDetails, chatStatuses: any) => {
  return useMemo(() => {
    const otherUserId = String(userDetails.id);
    const status = chatStatuses?.[otherUserId];
    
    return status ? {
      isOnline: status.isOnline,
      lastSeen: status.lastSeen,
    } : {
      isOnline: userDetails.isOnline,
      lastSeen: userDetails.lastSeen,
    };
  }, [userDetails.id, userDetails.isOnline, userDetails.lastSeen, chatStatuses]);
};

// ===============================
// ERROR BOUNDARY
// ===============================

class ChatErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Chat Error:', error, errorInfo);
    
    // Report to crash analytics in production
    if (__DEV__) {
      console.error('Error Info:', errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Text style={{ fontSize: 18, marginBottom: 10 }}>Chat Error</Text>
          <Text style={{ textAlign: 'center', marginBottom: 20 }}>
            Something went wrong. Please restart the chat.
          </Text>
          <Text onPress={() => this.setState({ hasError: false })} 
                style={{ color: 'blue', fontSize: 16 }}>
            Retry
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

// ===============================
// MAIN COMPONENT
// ===============================

const ChatScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<ChatScreenNavigationProp>();
  const route = useRoute<ChatScreenRouteProp>();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const auth = useSelector((state: RootState) => state.auth);
  const { chatStatuses } = useGlobalContext();
  const { socket } = useSocket();

  // Refs
  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const floatingDateTimer = useRef<NodeJS.Timeout | null>(null);
  const chatManagerRef = useRef<EnterpriseChatManager | null>(null);
  const scrollPositionRef = useRef(0);

  // User details
  const userDetails: UserDetails = useMemo(() => route.params?.user || {
    id: '',
    name: 'Unknown User',
    phoneNumber: '',
    profilePicture: '',
    username: '',
    isOnline: false,
    lastSeen: '',
    about: '',
  }, [route.params?.user]);

  // State
  const [chatState, setChatState] = useState<ChatState>({
    conversation: null,
    messages: [],
    hasMore: true,
    nextCursor: null,
    loadingMore: false,
    initialLoading: true,
    showFloatingDate: false,
    floatingDateText: '',
    currentVisibleDate: '',
    error: null,
  });

  const [uiState, setUIState] = useState<UIState>({
    message: '',
    modals: {
      emoji: false,
      options: false,
      menu: false,
      userDetails: false,
    },
  });

  // Custom hooks
  const chatUserStatus = useChatUserStatus(userDetails, chatStatuses);

  // Always compute processedMessages from chatState.messages for robust UI updates
  const processedMessages = useMemo(() => {
    // Sort messages by createdAt (descending) for inverted FlashList
    const sorted = [...chatState.messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return processMessagesWithDates(sorted);
  }, [chatState.messages]);

  // ===============================
  // EFFECT 1: INITIALIZATION & CLEANUP
  // ===============================
  useEffect(() => {
    let isActive = true;
    
    const initializeChat = async () => {
      try {
        // Get or create conversation
        let conversation = chatState.conversation;
        if (!conversation && userDetails.id) {
          const targetUserId = typeof userDetails.id === 'string' ? parseInt(userDetails.id, 10) : userDetails.id;
          conversation = await conversationApi.createOrGetPersonalConversation(targetUserId);
          if (isActive) {
            setChatState(prev => ({ ...prev, conversation }));
          }
        }

        // Initialize chat manager
        if (conversation?.id && auth?.user?.id && socket && isActive) {
          const updateState = (updates: Partial<ChatState>) => {
            if (isActive) {
              if (updates.messages) {
              }
              setChatState(prev => ({ ...prev, ...updates }));
            }
          };

          chatManagerRef.current = new EnterpriseChatManager(
            socket,
            conversation.id,
            auth.user.id,
            updateState
          );
        }
      } catch (error) {
        console.error('Chat initialization failed:', error);
        if (isActive) {
          setChatState(prev => ({ 
            ...prev, 
            initialLoading: false,
            error: 'Failed to initialize chat'
          }));
        }
      }
    };

    initializeChat();

    // App state change handler
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'background') {
        chatManagerRef.current?.flushStatusProcessor();
      }
    };

    let appStateSubscription: any;
    if (AppState.addEventListener) {
      appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
    }

    // Cleanup function
    return () => {
      isActive = false;
      if (appStateSubscription && typeof appStateSubscription.remove === 'function') {
        appStateSubscription.remove();
      }
      
      if (floatingDateTimer.current) {
        clearTimeout(floatingDateTimer.current);
      }
      
      chatManagerRef.current?.destroy();
      chatManagerRef.current = null;
    };
  }, [userDetails.id, auth?.user?.id, socket]);

  // ===============================
  // EFFECT 2: MESSAGE STATUS PROCESSING
  // ===============================
  useEffect(() => {
    if (!chatManagerRef.current || chatState.messages.length === 0) return;

    // Process message statuses with minimal overhead
    const processStatuses = () => {
      chatManagerRef.current?.processMessageStatuses();
    };

    // Use timeout to avoid blocking main thread
    const timeoutId = setTimeout(processStatuses, 100);
    
    return () => clearTimeout(timeoutId);
  }, [chatState.messages.length, chatState.conversation?.id]);

  // ===============================
  // CALLBACKS (ALL MEMOIZED)
  // ===============================

  const loadMoreMessages = useCallback(async () => {
    if (!chatManagerRef.current || !chatState.hasMore || chatState.loadingMore) return;

    setChatState(prev => ({ ...prev, loadingMore: true }));
    
    const result = await chatManagerRef.current.loadMoreMessages();
    
    if (!result.success) {
      setChatState(prev => ({
        ...prev,
        loadingMore: false,
        error: (result.error ?? 'Failed to load messages') as string | null,
      }));
    }
  }, [chatState.hasMore, chatState.loadingMore]);

  const sendMessage = useCallback(async () => {
    const messageText = uiState.message.trim();
    if (!messageText || !chatManagerRef.current) return;

    setUIState(prev => ({ ...prev, message: '' }));
    
    const success = await chatManagerRef.current.sendMessage(messageText);
    
    if (!success) {
      setUIState(prev => ({ ...prev, message: messageText }));
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  }, [uiState.message]);

  // Ultra-optimized scroll handler with 60fps throttling
  const handleScroll = useCallback(
    throttle((info: any) => {
    const { contentOffset, layoutMeasurement, contentSize } = info.nativeEvent;
    const scrollY = contentOffset.y;
      scrollPositionRef.current = scrollY;

      if (scrollY > 50 && processedMessages.length > 0) {
    const viewHeight = layoutMeasurement.height;
    const contentHeight = contentSize.height;
        const scrollRatio = scrollY / Math.max(contentHeight - viewHeight, 1);
      const visibleIndex = Math.floor(scrollRatio * processedMessages.length);
      const safeIndex = Math.min(Math.max(visibleIndex, 0), processedMessages.length - 1);
      const visibleMessage = processedMessages[safeIndex];

      if (visibleMessage) {
        const messageDate = new Date(visibleMessage.createdAt);
        const dateText = formatDateForHeader(messageDate);

          if (dateText !== chatState.currentVisibleDate) {
            setChatState(prev => ({
              ...prev,
              currentVisibleDate: dateText,
              floatingDateText: dateText,
              showFloatingDate: true
            }));

        if (floatingDateTimer.current) {
          clearTimeout(floatingDateTimer.current);
        }

        floatingDateTimer.current = setTimeout(() => {
              setChatState(prev => ({ ...prev, showFloatingDate: false }));
        }, 1500);
          }
      }
    } else {
        setChatState(prev => ({ ...prev, showFloatingDate: false }));
    }
    }, 16), // 60fps
    [processedMessages, chatState.currentVisibleDate]
  );

  // Render functions
  const renderMessage = useCallback(({ item }: { item: MessageWithDate }) => {
    return (
    <>
      {item.showDateHeader && (
        <DateHeader text={item.dateHeaderText!} theme={theme} />
      )}
      <MessageItem item={item} />
    </>
    );
  }, [theme]);

  const keyExtractor = useCallback((item: MessageWithDate, index: number) => (
    item.showDateHeader 
      ? `date-header-${item.dateHeaderText}-${index}`
      : `${item.id}-${item.createdAt}`
  ), []);

  const getItemType = useCallback((item: MessageWithDate) => (
    item.showDateHeader ? 'messageWithDate' : 'message'
  ), []);

  const renderListHeaderComponent = useCallback(() => {
    if (!chatState.loadingMore) return null;
    return (
      <View style={{
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: theme.background
      }}>
        <ActivityIndicator size="small" color={theme.primary} />
        <Text style={{
          color: theme.onSurfaceVariant,
          fontSize: 12,
          marginTop: 8
        }}>
          Loading...
        </Text>
      </View>
    );
  }, [chatState.loadingMore, theme]);

  // Modal handlers with single state update
  const updateModal = useCallback((modal: keyof UIState['modals'], visible: boolean) => {
    setUIState(prev => ({
      ...prev,
      modals: { ...prev.modals, [modal]: visible }
    }));
  }, []);

  const handleEmojiSelected = useCallback((emoji: string) => {
    setUIState(prev => ({ ...prev, message: prev.message + emoji }));
  }, []);

  const handleViewContact = useCallback(() => {
    setUIState(prev => ({
      ...prev,
      modals: { ...prev.modals, menu: false, userDetails: true }
    }));
  }, []);


  // Loading state
  if (chatState.initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ChatSkeleton />
      </SafeAreaView>
    );
  }

  // Error state
  if (chatState.error) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: theme.error, marginBottom: 20 }}>{chatState.error}</Text>
        <Text 
          onPress={() => setChatState(prev => ({ ...prev, error: null, initialLoading: true }))}
          style={{ color: theme.primary, fontSize: 16 }}
        >
          Retry
        </Text>
      </SafeAreaView>
    );
  }

  // ===============================
  // RENDER
  // ===============================

  return (
    <SafeAreaView style={styles.container}>
      <ChatHeader
        navigation={navigation}
        userDetails={{
          ...userDetails,
          isOnline: chatUserStatus.isOnline,
          lastSeen: chatUserStatus.lastSeen,
        }}
        fadeAnim={fadeAnim}
        slideAnim={slideAnim}
        setIsUserDetailsVisible={(visible) => updateModal('userDetails', visible)}
        setIsOptionsMenuVisible={(visible) => updateModal('menu', visible)}
      />

      <Animated.View
        style={[
          styles.messagesContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={{ backgroundColor: theme.background, flex: 1 }}>
          <FloatingDateIndicator
            visible={chatState.showFloatingDate}
            text={chatState.floatingDateText}
            theme={theme}
          />

          <FlashList
            ref={flatListRef}
            data={processedMessages}
            renderItem={renderMessage}
            keyExtractor={keyExtractor}
            getItemType={getItemType}
            inverted
            onEndReached={loadMoreMessages}
            onEndReachedThreshold={0.15}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 8 }}
            ListFooterComponent={renderListHeaderComponent}
            maintainVisibleContentPosition={{
              minIndexForVisible: 0,
              autoscrollToTopThreshold: 8,
            }}
            removeClippedSubviews={true}
            estimatedItemSize={85}
          />
        </View>
      </Animated.View>

      <ChatBottomItem
        message={uiState.message}
        setMessage={(message) => setUIState(prev => ({ ...prev, message }))}
        setIsOptionsModalVisible={(visible) => updateModal('options', visible)}
        setIsEmojiPickerVisible={(visible) => updateModal('emoji', visible)}
        sendMessage={sendMessage}
      />

      {/* Conditionally render modals to save memory */}
      {uiState.modals.emoji && (
      <EmojiPicker
          isVisible={true}
          onClose={() => updateModal('emoji', false)}
          onEmojiSelected={handleEmojiSelected}
        />
      )}

      {uiState.modals.options && (
      <OptionsModal
          isVisible={true}
          onClose={() => updateModal('options', false)}
          onSelectImage={() => updateModal('options', false)}
          onSelectVideo={() => updateModal('options', false)}
          onSelectDocument={() => updateModal('options', false)}
        />
      )}

      {uiState.modals.menu && (
      <OptionsMenuModal
          isVisible={true}
          onClose={() => updateModal('menu', false)}
          onViewContact={handleViewContact}
          onMuteNotifications={() => updateModal('menu', false)}
          onBlockContact={() => updateModal('menu', false)}
          onClearChat={() => updateModal('menu', false)}
        />
      )}

      {uiState.modals.userDetails && (
      <UserDetailsModal
          isVisible={true}
          onClose={() => updateModal('userDetails', false)}
          user={{
            ...userDetails,
            isOnline: chatUserStatus.isOnline,
            lastSeen: chatUserStatus.lastSeen,
          }}
        />
      )}
    </SafeAreaView>
  );
};

// ===============================
// EXPORT WITH ERROR BOUNDARY
// ===============================

const ChatScreenWithErrorBoundary: React.FC = () => (
  <ChatErrorBoundary>
    <ChatScreen />
  </ChatErrorBoundary>
);

export default memo(ChatScreenWithErrorBoundary);