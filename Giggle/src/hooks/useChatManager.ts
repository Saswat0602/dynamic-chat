import { useEffect, useRef, useCallback, useMemo } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { InteractionManager } from 'react-native';
import { conversationApi } from '../api/conversationApi';
import { processMessagesWithDates } from '../screens/chatScreen/chatHelperFunction';
import { ChatState, Message } from '../types/chatScreenTypes';
import uuid from 'react-native-uuid';


interface UseChatManagerProps {
  socket: any;
  conversationId: number;
  currentUserId: number;
  onStateUpdate: (updates: Partial<ChatState>) => void;
}

// Custom hook for enterprise chat management
export function useChatManager({
  socket,
  conversationId,
  currentUserId,
  onStateUpdate
}: UseChatManagerProps) {
  
  // Refs for stable references (prevent unnecessary re-renders)
  const messagesRef = useRef<Map<number, Message>>(new Map());
  const deliveredSetRef = useRef<Set<number>>(new Set());
  const readSetRef = useRef<Set<number>>(new Set());
  const deliveryBufferRef = useRef<Map<number, any>>(new Map());
  const isDestroyedRef = useRef(false);
  const statusProcessorRef = useRef<any>(null);
  const connectionManagerRef = useRef<any>(null);
  const memoryMonitorRef = useRef<any>(null);
  
  // Reanimated shared values for performance-critical operations
  const messageCount = useSharedValue(0);
  const isConnected = useSharedValue(false);

  // Memoized message utilities
  const messageUtils = useMemo(() => ({
    addMessage: (message: Message) => {
      if (typeof message.id === 'number') {
        messagesRef.current.set(message.id, message);
      } else if (message.clientMessageId) {
        // Use a negative hash of the clientMessageId as a temporary key, or just skip adding to the map by id
        // For simplicity, use clientMessageId as a string key in a separate map if needed
        // But for now, skip adding to the map by id if id is not a number
        // Optionally, you could maintain a separate map for string ids if needed
        // messagesRef.current.set(message.clientMessageId, message);
        // For now, do nothing
      }
      messageCount.value = messagesRef.current.size;
    },
    
    addMessages: (messages: Message[]) => {
      messages.forEach(msg => {
        if (typeof msg.id === 'number') {
          messagesRef.current.set(msg.id, msg);
        } else if (msg.clientMessageId) {
          // Skip adding to the map by id if id is not a number
        }
      });
      messageCount.value = messagesRef.current.size;
    },
    
    updateMessage: (messageId: number | string, updates: Partial<Message>) => {
      if (typeof messageId === 'number') {
        const existing = messagesRef.current.get(messageId);
        if (existing) {
          messagesRef.current.set(messageId, { ...existing, ...updates });
        }
      } else if (typeof messageId === 'string') {
        // Find the message with this clientMessageId
        for (const [key, msg] of messagesRef.current.entries()) {
          if (msg.clientMessageId === messageId) {
            messagesRef.current.set(key, { ...msg, ...updates });
            break;
          }
        }
      }
    },
    
    findMessage: (messageId: number | string) => {
      if (typeof messageId === 'number') {
        return messagesRef.current.get(messageId);
      }
      return undefined;
    },
    
    getMessages: () => Array.from(messagesRef.current.values()).sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    ),
    
    getRecentMessages: (count: number) => {
      const allMessages = Array.from(messagesRef.current.values());
      return allMessages
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, count);
    },
    
    clear: () => {
      messagesRef.current.clear();
      messageCount.value = 0;
    }
  }), []);

  console.log(messageUtils,"messageUtils in useChatManager=======")

  // Memoized event handlers to prevent unnecessary re-renders
  const handleNewMessage = useCallback((message: Message) => {
    if (isDestroyedRef.current || message.conversationId !== conversationId) {
      return;
    }
    console.log('[handleNewMessage] Incoming message object:', message);
    InteractionManager.runAfterInteractions(() => {
      const existingMessages = messageUtils.getMessages();
      console.log('[handleNewMessage] Local optimistic IDs:', existingMessages.map(m => m.clientMessageId));
      // Only match by clientMessageId
      let optimisticMsg = null;
      if (message.clientMessageId) {
        optimisticMsg = existingMessages.find(
          msg => msg.clientMessageId && msg.clientMessageId === message.clientMessageId
        );
      }
      if (optimisticMsg) {
        messageUtils.updateMessage(optimisticMsg.id, message);
        console.log('[handleNewMessage] Replaced optimistic message', optimisticMsg.id, 'with real message', message.id);
      } else {
        messageUtils.addMessage(message);
      }
      // Only check for buffered delivery events if id is a number
      if (typeof message.id === 'number') {
        const bufferedEvent = deliveryBufferRef.current.get(message.id);
        if (bufferedEvent) {
          handleMessageDelivered(bufferedEvent);
          deliveryBufferRef.current.delete(message.id);
        }
      }
      onStateUpdate({ messages: messageUtils.getMessages() });
      console.log('[useChatManager] Current message IDs after add:', Array.from(messagesRef.current.keys()));
    });
  }, [conversationId, currentUserId, messageUtils, onStateUpdate]);

  const handleMessageDelivered = useCallback((data: { messageId: number; userId: number; deliveredAt: string }) => {
    if (isDestroyedRef.current) return;
    console.log(messageUtils, "messageUtils in handleMessageDelivered=======");
    console.log('[useChatManager] handleMessageDelivered: looking for messageId', data.messageId);
    console.log('[useChatManager] Current message IDs:', Array.from(messagesRef.current.keys()));
    // Only look up by number id
    const message = typeof data.messageId === 'number' ? messageUtils.findMessage(data.messageId) : undefined;
    console.log(message, "message in handleMessageDelivered=======", currentUserId);
    if (message) {
      const currentDeliveredTo = message.deliveryStatus?.deliveredTo || [];
      console.log(currentDeliveredTo, "currentDeliveredTo=======");
      if (!currentDeliveredTo.includes(data.userId)) {
        messageUtils.updateMessage(data.messageId, {
          deliveryStatus: {
            isDelivered: true,
            deliveredTo: [...currentDeliveredTo, data.userId],
            isRead: message.deliveryStatus?.isRead ?? false,
            readBy: message.deliveryStatus?.readBy ?? [],
            myStatus: message.deliveryStatus?.myStatus
          }
        });
        console.log(messageUtils, "messageUtils=======");
        console.log(messageUtils.getMessages(), "messageUtils.getMessages()=======");
        onStateUpdate({ messages: messageUtils.getMessages() });
      }
    } else {
      // Buffer the event
      deliveryBufferRef.current.set(data.messageId, data);
    }
  }, [messageUtils, onStateUpdate, currentUserId]);

  const handleMessageRead = useCallback((data: { clientMessageId: string; userId: number; readAt: string }) => {
    console.log('[handleMessageRead] Received messageRead event:', data);
    if (isDestroyedRef.current) return;
    // Only update local state, do NOT emit messageRead in response
    const existingMessages = messageUtils.getMessages();
    const message = existingMessages.find(
      msg => msg.clientMessageId && msg.clientMessageId === data.clientMessageId
    );
    if (message) {
      const currentReadBy = message.deliveryStatus?.readBy || [];
      if (!currentReadBy.includes(data.userId) && message.clientMessageId) {
        console.log('[handleMessageRead] Updating local state for', message.clientMessageId, 'adding userId', data.userId, 'currentReadBy:', currentReadBy);
        messageUtils.updateMessage(message.clientMessageId, {
          deliveryStatus: {
            isDelivered: message.deliveryStatus?.isDelivered ?? false,
            deliveredTo: message.deliveryStatus?.deliveredTo ?? [],
            isRead: true,
            readBy: [...currentReadBy, data.userId],
            myStatus: message.deliveryStatus?.myStatus
          }
        });
        onStateUpdate({ messages: messageUtils.getMessages() });
        console.log('[useChatManager] Updated messages after messageRead:', messageUtils.getMessages());
      }
    }
  }, [messageUtils, onStateUpdate]);

  const handleConnect = useCallback(() => {
    console.log('[useChatManager] Connected');
    isConnected.value = true;
  }, []);

  const handleDisconnect = useCallback(() => {
    console.log('[useChatManager] Disconnected');
    isConnected.value = false;
  }, []);

  const handleReconnect = useCallback(() => {
    console.log('[useChatManager] Reconnected');
    isConnected.value = true;
    if (socket && conversationId) {
      socket.emit('joinConversation', { conversationId });
    }
  }, [socket, conversationId]);

  // Socket setup effect
  useEffect(() => {
    if (!socket || isDestroyedRef.current) return;

    const eventHandlers = {
      newMessage: handleNewMessage,
      messageDelivered: (data: any) => {
        if (data.conversationId === conversationId) {
          handleMessageDelivered(data);
        }
      },
      messageRead: (data: any) => {
        if (data.conversationId === conversationId) {
          handleMessageRead(data);
        }
      },
      connect: handleConnect,
      disconnect: handleDisconnect,
      reconnect: handleReconnect
    };

    // Register listeners
    Object.entries(eventHandlers).forEach(([event, handler]) => {
      socket.on(event, handler);
    });

    // Join conversation
    socket.emit('joinConversation', { conversationId });

    // Cleanup function
    return () => {
      Object.keys(eventHandlers).forEach(event => {
        socket.off(event);
      });
      socket.emit('leaveConversation', { conversationId });
    };
  }, [socket, conversationId, handleNewMessage, handleMessageDelivered, handleMessageRead, handleConnect, handleDisconnect, handleReconnect]);

  // Initialize chat data
  useEffect(() => {
    const initializeChat = async () => {
      try {
        const { messages, hasMore, nextCursor } = await conversationApi.getMessages(conversationId);
        
        InteractionManager.runAfterInteractions(() => {
          messageUtils.addMessages(messages.reverse());
          onStateUpdate({
            messages: messageUtils.getMessages(),
            hasMore,
            nextCursor,
            initialLoading: false
          });
        });
      } catch (error) {
        console.error('[useChatManager] Initialization failed:', error);
        onStateUpdate({ 
          initialLoading: false, 
          error: 'Failed to load chat history' 
        });
      }
    };

    initializeChat();
  }, [conversationId, messageUtils, onStateUpdate]);

  // Public API methods
  const loadMoreMessages = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (isDestroyedRef.current) return { success: false, error: 'Hook destroyed' };
    
    try {
      const { messages, hasMore, nextCursor } = await conversationApi.getMessages(
        conversationId, 
        messageCount.value
      );

      InteractionManager.runAfterInteractions(() => {
        messageUtils.addMessages(messages.reverse());
        onStateUpdate({
          messages: messageUtils.getMessages(),
          hasMore,
          nextCursor,
          loadingMore: false
        });
      });

      return { success: true };
    } catch (error) {
      console.error('[useChatManager] Load more failed:', error);
      return { success: false, error: 'Failed to load messages' };
    }
  }, [conversationId, messageUtils, onStateUpdate]);

  const sendMessage = useCallback(async (content: string, messageType: string = 'TEXT'): Promise<boolean> => {
    if (isDestroyedRef.current || !content.trim()) return false;

    try {
      if (socket) {
        // Create optimistic message
        const clientMessageId = uuid.v4() as string;
        const optimisticMessage: Message = {
          id: clientMessageId,
          content: content.trim(),
          senderId: currentUserId,
          conversationId,
          createdAt: new Date().toISOString(),
          type: messageType,
          clientMessageId,
          sender: {
            id: currentUserId,
            name: 'You',
            profilePicture: '',
          },
          deliveryStatus: {
            isDelivered: false,
            deliveredTo: [],
            isRead: false,
            readBy: [],
          }
        };
        
        // Add optimistic message immediately
        messageUtils.addMessage(optimisticMessage);
        onStateUpdate({ messages: messageUtils.getMessages() });
        
        // Send via socket
        socket.emit('sendMessage', {
          conversationId,
          senderId: currentUserId,
          content: content.trim(),
          messageType,
          clientMessageId,
        });
        
        return true;
      } else {
        // Fallback to REST API
        const clientMessageId = uuid.v4() as string;
        const sentMsg = await conversationApi.sendMessage(conversationId, content.trim(), messageType, clientMessageId);
        messageUtils.addMessage(sentMsg);
        onStateUpdate({ messages: messageUtils.getMessages() });
        return true;
      }
    } catch (error) {
      console.error('[useChatManager] Send message failed:', error);
      return false;
    }
  }, [socket, currentUserId, conversationId, messageUtils, onStateUpdate]);

  const emitDeliveryStatus = useCallback((clientMessageId: string) => {
    if (!clientMessageId || typeof clientMessageId !== 'string') {
      console.warn('[emitDeliveryStatus] Invalid clientMessageId:', clientMessageId);
      return;
    }
    if (socket) {
      socket.emit('messageDelivered', { clientMessageId, conversationId });
    }
  }, [socket, conversationId]);

  const emitReadStatus = useCallback((clientMessageId: string) => {
    if (!clientMessageId || typeof clientMessageId !== 'string') {
      console.warn('[emitReadStatus] Invalid clientMessageId:', clientMessageId);
      return;
    }
    console.log('[emitReadStatus] Emitting messageRead for clientMessageId:', clientMessageId);
    if (socket) {
      socket.emit('messageRead', { clientMessageId, conversationId });
    }
  }, [socket, conversationId]);

  const processMessageStatuses = useCallback(() => {
    if (isDestroyedRef.current) return;
    const recentMessages = messageUtils.getRecentMessages(50);
    recentMessages.forEach(msg => {
      if (msg.senderId !== currentUserId) {
        const deliveredTo = msg.deliveryStatus?.deliveredTo || [];
        const readBy = msg.deliveryStatus?.readBy || [];
        const isDelivered = msg.deliveryStatus?.isDelivered ?? false;
        const isRead = msg.deliveryStatus?.isRead ?? false;
        const myStatus = msg.deliveryStatus?.myStatus;
        // Only emit for messages with a valid clientMessageId
        if (msg.clientMessageId && typeof msg.clientMessageId === 'string' && !deliveredTo.includes(currentUserId) && !readBy.includes(currentUserId)) {
          console.log('[processMessageStatuses] Emitting messageDelivered for', msg.clientMessageId, 'by', currentUserId, 'deliveredTo:', deliveredTo, 'readBy:', readBy);
          emitDeliveryStatus(msg.clientMessageId);
          // Optimistically update
          messageUtils.updateMessage(msg.clientMessageId, {
            deliveryStatus: {
              isDelivered: true,
              deliveredTo: [...deliveredTo, currentUserId],
              isRead,
              readBy,
              myStatus
            }
          });
        }
        if (msg.clientMessageId && typeof msg.clientMessageId === 'string' && !readBy.includes(currentUserId)) {
          console.log('[processMessageStatuses] Emitting messageRead for', msg.clientMessageId, 'by', currentUserId, 'readBy:', readBy);
          emitReadStatus(msg.clientMessageId);
          // Optimistically update
          messageUtils.updateMessage(msg.clientMessageId, {
            deliveryStatus: {
              isDelivered,
              deliveredTo,
              isRead: true,
              readBy: [...readBy, currentUserId],
              myStatus
            }
          });
        }
      }
    });
  }, [currentUserId, messageUtils, emitDeliveryStatus, emitReadStatus]);

  const getProcessedMessages = useCallback((messages?: Message[]) => {
    const msgs = messages || messageUtils.getMessages();
    return processMessagesWithDates(msgs);
  }, [messageUtils]);

  // Cleanup effect
  useEffect(() => {
    return () => {
      isDestroyedRef.current = true;
      messageUtils.clear();
      deliveredSetRef.current.clear();
      readSetRef.current.clear();
      deliveryBufferRef.current.clear();
    };
  }, [messageUtils]);

  // Return stable API
  return useMemo(() => ({
    // Methods
    loadMoreMessages,
    sendMessage,
    emitDeliveryStatus,
    emitReadStatus,
    processMessageStatuses,
    getProcessedMessages,
    
    // Getters
    getMessages: messageUtils.getMessages,
    getMessageCount: () => messageCount.value,
    isConnected: () => isConnected.value,
    
    // Utils for performance monitoring
    getMemoryStats: () => ({
      messageCount: messageCount.value,
      deliveredCount: deliveredSetRef.current.size,
      readCount: readSetRef.current.size,
      bufferSize: deliveryBufferRef.current.size
    })
  }), [
    loadMoreMessages,
    sendMessage,
    emitDeliveryStatus,
    emitReadStatus,
    processMessageStatuses,
    getProcessedMessages,
    messageUtils.getMessages
  ]);
}