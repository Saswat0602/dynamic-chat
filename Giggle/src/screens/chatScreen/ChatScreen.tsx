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
import { useChatManager } from '../../hooks/useChatManager';
import useChatUserStatus from '../../hooks/useChatUserStatus';
import { ChatState, Message, MessageWithDate, UIState, UserDetails } from '../../types/chatScreenTypes';





// Simple throttle function for scroll optimization
const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): T => {
  let inThrottle: boolean = false;
  let lastResult: ReturnType<T>;
  
  return ((...args: Parameters<T>): ReturnType<T> => {
    if (!inThrottle) {
      lastResult = func.apply(null, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
    return lastResult;
  }) as T;
};

type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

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
    nextCursor: undefined,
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

  const chatUserStatus = useChatUserStatus(userDetails, chatStatuses);

  const processedMessages = useMemo(() => {
    const sorted = [...chatState.messages].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return processMessagesWithDates(sorted);
  }, [chatState.messages]);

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

    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'background') {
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
    };
  }, [userDetails.id]);


  const chatManager = useChatManager({
    socket,
    conversationId: chatState.conversation?.id || 0,
    currentUserId: auth?.user?.id || 0,
    onStateUpdate: (updates: Partial<ChatState>) => {
      setChatState(prev => ({ ...prev, ...updates }));
    }
  });


  useEffect(() => {
    if (!chatManager || chatState.messages.length === 0) return;
    const processStatuses = () => {
      chatManager.processMessageStatuses();
    };
    const timeoutId = setTimeout(processStatuses, 100);

    return () => clearTimeout(timeoutId);
  }, [chatState.messages.length, chatState.conversation?.id, chatManager]);


  const loadMoreMessages = useCallback(async () => {
    if (!chatManager || !chatState.hasMore || chatState.loadingMore) return;
    setChatState(prev => ({ ...prev, loadingMore: true }));
    const result = await chatManager.loadMoreMessages();

    if (!result.success) {
      setChatState(prev => ({
        ...prev,
        loadingMore: false,
        error: (result.error ?? 'Failed to load messages') as string | null,
      }));
    }
  }, [chatState.hasMore, chatState.loadingMore, chatManager]);

  const sendMessage = useCallback(async () => {
    const messageText = uiState.message.trim();
    if (!messageText || !chatManager) return;

    setUIState(prev => ({ ...prev, message: '' }));

    const success = await chatManager.sendMessage(messageText);

    if (!success) {
      setUIState(prev => ({ ...prev, message: messageText }));
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
  }, [uiState.message, chatManager]);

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



export default memo(ChatScreen);