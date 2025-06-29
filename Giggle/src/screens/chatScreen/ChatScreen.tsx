import React, {
  useState,
  useRef,
  useCallback,
  useMemo,
  useEffect,
  memo,
  startTransition,
} from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Animated,
  ActivityIndicator,
  InteractionManager,
  Alert,
  AppState,
  Platform,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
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
import { createThrottle, formatDateForHeader, processMessagesWithDates } from './chatHelperFunction';
import { DateHeader, FloatingDateIndicator } from './components/DateComponents';
import ChatSkeleton from '../../components/loaders/ChatSkeleton';
import ChatBottomItem from './components/ChatBottom';
import { useGlobalContext } from '../../context/GlobalContext';
import { useChatManager } from '../../hooks/useChatManager';
import useChatUserStatus from '../../hooks/useChatUserStatus';
import { ChatState, MessageWithDate, UIState, UserDetails } from '../../types/chatScreenTypes';

// Performance constants
const PERFORMANCE_CONFIG = {
  THROTTLE_SCROLL_MS: 16, // 60fps
  FLOATING_DATE_HIDE_DELAY: 2000,
  MESSAGE_LOAD_THRESHOLD: 0.1,
  ESTIMATED_MESSAGE_HEIGHT: 85,
  STATUS_PROCESS_INTERVAL: 2000, // Reduced frequency
  SCROLL_DEBOUNCE_MS: 100,
  MAX_VISIBLE_MESSAGES: 100, // Virtual scrolling optimization
} as const;

const VISIBLE_CONTENT_CONFIG = {
  minIndexForVisible: 0,
  autoscrollToTopThreshold: 10,
} as const;

type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

// Optimized scroll handler with better performance
const createOptimizedScrollHandler = (
  processedMessages: MessageWithDate[],
  currentVisibleDate: string,
  onDateChange: (dateText: string) => void,
  onShowFloatingDate: (show: boolean) => void
) => {
  let lastProcessedIndex = -1;
  let hideTimeout: NodeJS.Timeout | null = null;

  return createThrottle((info: any) => {
    const { contentOffset, layoutMeasurement, contentSize } = info.nativeEvent;
    const scrollY = contentOffset.y;

    // Only process if we have messages and significant scroll
    if (scrollY < 50 || processedMessages.length === 0) {
      onShowFloatingDate(false);
      return;
    }

    // Calculate visible index more efficiently
    const viewHeight = layoutMeasurement.height;
    const contentHeight = contentSize.height;
    const scrollRatio = Math.min(scrollY / Math.max(contentHeight - viewHeight, 1), 1);
    const visibleIndex = Math.floor(scrollRatio * processedMessages.length);
    const safeIndex = Math.min(Math.max(visibleIndex, 0), processedMessages.length - 1);

    // Skip if same index to reduce processing
    if (safeIndex === lastProcessedIndex) return;
    lastProcessedIndex = safeIndex;

    const visibleMessage = processedMessages[safeIndex];
    if (visibleMessage?.createdAt) {
      const messageDate = new Date(visibleMessage.createdAt);
      const dateText = formatDateForHeader(messageDate);

      if (dateText !== currentVisibleDate) {
        onDateChange(dateText);
        onShowFloatingDate(true);

        // Clear previous timeout
        if (hideTimeout) clearTimeout(hideTimeout);
        
        // Set new timeout
        hideTimeout = setTimeout(() => onShowFloatingDate(false), PERFORMANCE_CONFIG.FLOATING_DATE_HIDE_DELAY);
      }
    }
  }, PERFORMANCE_CONFIG.THROTTLE_SCROLL_MS);
};

const ChatScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<ChatScreenNavigationProp>();
  const route = useRoute<ChatScreenRouteProp>();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const auth = useSelector((state: RootState) => state.auth);
  const { chatStatuses } = useGlobalContext();
  const { socket, isConnected } = useSocket();

  // Consolidated refs for better performance
  const refs = useRef({
    flatList: null as any,
    fadeAnim: new Animated.Value(1),
    slideAnim: new Animated.Value(0),
    scrollPosition: 0,
    isActive: true,
    statusProcessInterval: null as NodeJS.Timeout | null,
    scrollHandler: null as any,
  });

  // Memoized user details - single source of truth
  const userDetails: UserDetails = useMemo(() => ({
    id: route.params?.user?.id || '',
    name: route.params?.user?.name || 'Unknown User',
    phoneNumber: route.params?.user?.phoneNumber || '',
    profilePicture: route.params?.user?.profilePicture || '',
    username: route.params?.user?.username || '',
    isOnline: route.params?.user?.isOnline || false,
    lastSeen: route.params?.user?.lastSeen || '',
    about: route.params?.user?.about || '',
  }), [route.params?.user]);

  // Optimized state structure - single state object
  const [state, setState] = useState(() => ({
    // Chat state
    conversation: null as any,
    messages: [] as any[],
    hasMore: true,
    nextCursor: undefined as any,
    loadingMore: false,
    initialLoading: true,
    error: null as string | null,
    
    // UI state
    message: '',
    keyboardHeight: 0,
    modals: {
      emoji: false,
      options: false,
      menu: false,
      userDetails: false,
    },
    
    // Floating date state
    showFloatingDate: false,
    floatingDateText: '',
    currentVisibleDate: '',
  }));

  // User status hook
  const chatUserStatus = useChatUserStatus(userDetails, chatStatuses);

  // Optimized state updater
  const updateState = useCallback((updates: Partial<typeof state>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Chat manager with optimized callbacks
  const chatManager = useChatManager({
    socket,
    conversationId: state.conversation?.id || 0,
    currentUserId: auth?.user?.id || 0,
    onStateUpdate: useCallback((updates: any) => {
      if (!refs.current.isActive) return;
      
      startTransition(() => {
        updateState(updates);
      });
    }, [updateState])
  });

  // Memoized processed messages with virtual scrolling optimization
  const processedMessages = useMemo(() => {
    if (!state.messages.length) return [];

    const sorted = [...state.messages].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    
    // Apply virtual scrolling for large message lists
    const messages = sorted.length > PERFORMANCE_CONFIG.MAX_VISIBLE_MESSAGES 
      ? sorted.slice(0, PERFORMANCE_CONFIG.MAX_VISIBLE_MESSAGES)
      : sorted;
      
    return processMessagesWithDates(messages);
  }, [state.messages]);

  // Single initialization effect
  useEffect(() => {
    const initializeChat = async () => {
      if (!userDetails.id || !refs.current.isActive) return;

      try {
        const targetUserId = typeof userDetails.id === 'string'
          ? parseInt(userDetails.id, 10)
          : userDetails.id;

        if (isNaN(targetUserId)) {
          throw new Error('Invalid user ID');
        }

        const conversation = await conversationApi.createOrGetPersonalConversation(targetUserId);

        if (refs.current.isActive) {
          updateState({
            conversation,
            initialLoading: false
          });
        }
      } catch (error) {
        console.error('[ChatScreen] Initialization failed:', error);
        if (refs.current.isActive) {
          updateState({
            initialLoading: false,
            error: 'Failed to initialize chat. Please try again.'
          });
        }
      }
    };

    initializeChat();
  }, [userDetails.id, updateState]);

  // Optimized scroll handler creation
  useEffect(() => {
    refs.current.scrollHandler = createOptimizedScrollHandler(
      processedMessages,
      state.currentVisibleDate,
      (dateText: string) => updateState({ 
        currentVisibleDate: dateText, 
        floatingDateText: dateText 
      }),
      (show: boolean) => updateState({ showFloatingDate: show })
    );

    return () => {
      refs.current.scrollHandler?.cancel();
    };
  }, [processedMessages, state.currentVisibleDate, updateState]);

  // Consolidated focus effect for better performance
  useFocusEffect(
    useCallback(() => {
      refs.current.isActive = true;

      if (!chatManager || !state.conversation?.id) return;

      // Process message statuses with reduced frequency
      const processStatuses = () => {
        if (refs.current.isActive) {
          InteractionManager.runAfterInteractions(() => {
            chatManager.processMessageStatuses();
          });
        }
      };

      // Process immediately
      processStatuses();
      
      // Set up interval with reduced frequency
      refs.current.statusProcessInterval = setInterval(
        processStatuses, 
        PERFORMANCE_CONFIG.STATUS_PROCESS_INTERVAL
      );

      // App state handler
      const handleAppStateChange = (nextAppState: string) => {
        if (nextAppState === 'active' && refs.current.isActive) {
          processStatuses();
        }
      };

      const subscription = AppState.addEventListener('change', handleAppStateChange);

      return () => {
        refs.current.isActive = false;
        if (refs.current.statusProcessInterval) {
          clearInterval(refs.current.statusProcessInterval);
          refs.current.statusProcessInterval = null;
        }
        subscription?.remove();
      };
    }, [chatManager, state.conversation?.id])
  );

  // Optimized message operations
  const messageOperations = useMemo(() => ({
    loadMore: async () => {
      if (!chatManager || !state.hasMore || state.loadingMore || state.initialLoading) {
        return;
      }

      updateState({ loadingMore: true });

      try {
        const result = await chatManager.loadMoreMessages();
        if (!result.success && refs.current.isActive) {
          updateState({
            loadingMore: false,
            error: result.error || 'Failed to load messages'
          });
        }
      } catch (error) {
        console.error('[ChatScreen] Load more failed:', error);
        if (refs.current.isActive) {
          updateState({
            loadingMore: false,
            error: 'Failed to load messages'
          });
        }
      }
    },

    send: async () => {
      const messageText = state.message.trim();
      if (!messageText || !chatManager || !isConnected) {
        if (!isConnected) {
          Alert.alert('Connection Error', 'Please check your internet connection and try again.');
        }
        return;
      }

      // Clear input immediately for better UX
      updateState({ message: '' });

      try {
        const success = await chatManager.sendMessage(messageText);
        if (!success) {
          updateState({ message: messageText });
          Alert.alert('Send Failed', 'Failed to send message. Please try again.');
        }
      } catch (error) {
        console.error('[ChatScreen] Send message error:', error);
        updateState({ message: messageText });
        Alert.alert('Send Failed', 'Failed to send message. Please try again.');
      }
    }
  }), [chatManager, state.hasMore, state.loadingMore, state.initialLoading, state.message, isConnected, updateState]);

  // Optimized event handlers
  const eventHandlers = useMemo(() => ({
    scroll: (info: any) => {
      refs.current.scrollPosition = info.nativeEvent.contentOffset.y;
      refs.current.scrollHandler?.(info);
    },

    updateModal: (modal: keyof typeof state.modals, visible: boolean) => {
      updateState({
        modals: { ...state.modals, [modal]: visible }
      });
    },

    emojiSelected: (emoji: string) => {
      updateState({ message: state.message + emoji });
    },

    viewContact: () => {
      updateState({
        modals: { 
          ...state.modals, 
          menu: false, 
          userDetails: true 
        }
      });
    },

    messageChange: (message: string) => {
      updateState({ message });
    }
  }), [state.modals, state.message, updateState]);

  // Memoized render functions
  const renderFunctions = useMemo(() => ({
    message: ({ item }: { item: MessageWithDate }) => (
      <>
        {item.showDateHeader && (
          <DateHeader text={item.dateHeaderText!} theme={theme} />
        )}
        <MessageItem item={item} />
      </>
    ),

    listHeader: () => {
      if (!state.loadingMore) return null;
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={theme.primary} />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      );
    }
  }), [theme, styles, state.loadingMore]);

  // Optimized key extractor
  const keyExtractor = useCallback((item: MessageWithDate, index: number) => {
    return item.showDateHeader 
      ? `date-header-${item.dateHeaderText}-${index}`
      : `message-${item.id}-${item.createdAt}`;
  }, []);

  const getItemType = useCallback((item: MessageWithDate) => {
    return item.showDateHeader ? 'dateHeader' : 'message';
  }, []);

  // Loading state
  if (state.initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ChatSkeleton />
      </SafeAreaView>
    );
  }

  // Error state
  if (state.error) {
    return (
      <SafeAreaView style={[styles.container, styles.errorContainer]}>
        <Text style={styles.errorText}>{state.error}</Text>
        <Text
          onPress={() => updateState({ error: null, initialLoading: true })}
          style={styles.retryButton}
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
        fadeAnim={refs.current.fadeAnim}
        slideAnim={refs.current.slideAnim}
        setIsUserDetailsVisible={(visible) => eventHandlers.updateModal('userDetails', visible)}
        setIsOptionsMenuVisible={(visible) => eventHandlers.updateModal('menu', visible)}
      />

      <Animated.View
        style={[
          styles.messagesContainer,
          styles.animatedContainer,
          {
            opacity: refs.current.fadeAnim,
            transform: [{ translateY: refs.current.slideAnim }],
            marginBottom: state.keyboardHeight > 0 ? state.keyboardHeight : 0
          }
        ]}
      >
        <View style={styles.messagesBackground}>
          <FloatingDateIndicator
            visible={state.showFloatingDate}
            text={state.floatingDateText}
            theme={theme}
          />

          <FlashList
            ref={refs.current.flatList}
            data={processedMessages}
            renderItem={renderFunctions.message}
            keyExtractor={keyExtractor}
            getItemType={getItemType}
            inverted
            onEndReached={messageOperations.loadMore}
            onEndReachedThreshold={PERFORMANCE_CONFIG.MESSAGE_LOAD_THRESHOLD}
            onScroll={eventHandlers.scroll}
            scrollEventThrottle={PERFORMANCE_CONFIG.THROTTLE_SCROLL_MS}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={renderFunctions.listHeader}
            maintainVisibleContentPosition={VISIBLE_CONTENT_CONFIG}
            removeClippedSubviews={Platform.OS === 'android'}
            estimatedItemSize={PERFORMANCE_CONFIG.ESTIMATED_MESSAGE_HEIGHT}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
          />
        </View>
      </Animated.View>

      <ChatBottomItem
        message={state.message}
        setMessage={eventHandlers.messageChange}
        setIsOptionsModalVisible={(visible) => eventHandlers.updateModal('options', visible)}
        setIsEmojiPickerVisible={(visible) => eventHandlers.updateModal('emoji', visible)}
        sendMessage={messageOperations.send}
      />

      {/* Modals */}
      <EmojiPicker
        isVisible={state.modals.emoji}
        onClose={() => eventHandlers.updateModal('emoji', false)}
        onEmojiSelected={eventHandlers.emojiSelected}
      />

      <OptionsModal
        isVisible={state.modals.options}
        onClose={() => eventHandlers.updateModal('options', false)}
        onSelectImage={() => eventHandlers.updateModal('options', false)}
        onSelectVideo={() => eventHandlers.updateModal('options', false)}
        onSelectDocument={() => eventHandlers.updateModal('options', false)}
      />

      <OptionsMenuModal
        isVisible={state.modals.menu}
        onClose={() => eventHandlers.updateModal('menu', false)}
        onViewContact={eventHandlers.viewContact}
        onMuteNotifications={() => eventHandlers.updateModal('menu', false)}
        onBlockContact={() => eventHandlers.updateModal('menu', false)}
        onClearChat={() => eventHandlers.updateModal('menu', false)}
      />

      <UserDetailsModal
        isVisible={state.modals.userDetails}
        onClose={() => eventHandlers.updateModal('userDetails', false)}
        user={{
          ...userDetails,
          isOnline: chatUserStatus.isOnline,
          lastSeen: chatUserStatus.lastSeen,
        }}
      />
    </SafeAreaView>
  );
};

export default memo(ChatScreen);