// Fixed useChatManager.ts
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

export function useChatManager({
  socket,
  conversationId,
  currentUserId,
  onStateUpdate
}: UseChatManagerProps) {

  // Stable refs - these don't cause re-renders
  const messagesRef = useRef<Map<number, Message>>(new Map());
  const deliveryBufferRef = useRef<Map<number, any>>(new Map());
  const isDestroyedRef = useRef(false);
  const currentUserIdRef = useRef(currentUserId);
  const conversationIdRef = useRef(conversationId);
  const onStateUpdateRef = useRef(onStateUpdate);

  // Store handler references for proper cleanup
  const handlersRef = useRef<{
    handleNewMessage?: (message: Message) => void;
    handleMessageDelivered?: (data: any) => void;
    handleMessageRead?: (data: any) => void;
    handleConnect?: () => void;
    handleDisconnect?: () => void;
    handleReconnect?: () => void;
  }>({});

  // Update refs when props change (avoids stale closures)
  currentUserIdRef.current = currentUserId;
  conversationIdRef.current = conversationId;
  onStateUpdateRef.current = onStateUpdate;

  // Shared values for performance
  const messageCount = useSharedValue(0);
  const isConnected = useSharedValue(false);

  // Stable message utilities (no dependencies)
  const messageUtils = useMemo(() => ({
    addMessage: (message: Message) => {
      if (typeof message.id === 'number') {
        messagesRef.current.set(message.id, message);
        messageCount.value = messagesRef.current.size;
      }
    },

    addMessages: (messages: Message[]) => {
      messages.forEach(msg => {
        if (typeof msg.id === 'number') {
          messagesRef.current.set(msg.id, msg);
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

  // Stable event handlers using refs to avoid stale closures
  const eventHandlers = useMemo(() => ({
    handleNewMessage: (message: Message) => {
      // Only handle messages for THIS conversation
      if (isDestroyedRef.current || message.conversationId !== conversationIdRef.current) {
        return;
      }


      InteractionManager.runAfterInteractions(() => {
        const existingMessages = messageUtils.getMessages();

        let optimisticMsg = null;
        if (message.clientMessageId) {
          optimisticMsg = existingMessages.find(
            msg => msg.clientMessageId && msg.clientMessageId === message.clientMessageId
          );
        }

        if (optimisticMsg) {
          messageUtils.updateMessage(optimisticMsg.id, message);
        } else {
          messageUtils.addMessage(message);
        }

        // Handle buffered delivery events
        if (typeof message.id === 'number') {
          const bufferedEvent = deliveryBufferRef.current.get(message.id);
          if (bufferedEvent) {
            eventHandlers.handleMessageDelivered(bufferedEvent);
            deliveryBufferRef.current.delete(message.id);
          }
        }

        onStateUpdateRef.current({ messages: messageUtils.getMessages() });
      });
    },

    handleMessageDelivered: (data: { messageId: number; clientMessageId?: string; userId: number; deliveredAt: string; conversationId: number }) => {
      console.log('[useChatManager] handleMessageDelivered received:', data);
      if (isDestroyedRef.current || data.conversationId !== conversationIdRef.current) return;

      let message = undefined;
      if (typeof data.messageId === 'number') {
        message = messageUtils.findMessage(data.messageId);
      }
      if (!message && data.clientMessageId) {
        // Try to find by clientMessageId (for optimistic messages)
        const allMessages = messageUtils.getMessages();
        message = allMessages.find(msg => msg.clientMessageId === data.clientMessageId);
      }
      console.log('[useChatManager] Message before update:', message);
      if (message) {
        const currentDeliveredTo = message.deliveryStatus?.deliveredTo || [];
        if (!currentDeliveredTo.includes(data.userId)) {
          // Update by id if possible, else by clientMessageId
          if (typeof message.id === 'number') {
            messageUtils.updateMessage(message.id, {
              deliveryStatus: {
                isDelivered: true,
                deliveredTo: [...currentDeliveredTo, data.userId],
                isRead: message.deliveryStatus?.isRead ?? false,
                readBy: message.deliveryStatus?.readBy ?? [],
                myStatus: message.deliveryStatus?.myStatus
              }
            });
            const updatedMsg = messageUtils.findMessage(message.id);
            console.log('[useChatManager] Message after update:', updatedMsg);
          } else if (message.clientMessageId) {
            messageUtils.updateMessage(message.clientMessageId, {
              deliveryStatus: {
                isDelivered: true,
                deliveredTo: [...currentDeliveredTo, data.userId],
                isRead: message.deliveryStatus?.isRead ?? false,
                readBy: message.deliveryStatus?.readBy ?? [],
                myStatus: message.deliveryStatus?.myStatus
              }
            });
            const updatedMsg = messageUtils.getMessages().find(m => m.clientMessageId === message.clientMessageId);
            console.log('[useChatManager] Message after update (by clientMessageId):', updatedMsg);
          }
          onStateUpdateRef.current({ messages: messageUtils.getMessages() });
        }
      } else {
        deliveryBufferRef.current.set(data.messageId, data);
      }
    },

    handleMessageRead: (data: { clientMessageId: string; userId: number; readAt: string; conversationId: number }) => {
      if (isDestroyedRef.current || data.conversationId !== conversationIdRef.current) return;

      const existingMessages = messageUtils.getMessages();
      const message = existingMessages.find(
        msg => msg.clientMessageId && msg.clientMessageId === data.clientMessageId
      );

      if (message) {
        const currentReadBy = message.deliveryStatus?.readBy || [];
        if (!currentReadBy.includes(data.userId) && message.clientMessageId) {
          messageUtils.updateMessage(message.clientMessageId, {
            deliveryStatus: {
              isDelivered: message.deliveryStatus?.isDelivered ?? false,
              deliveredTo: message.deliveryStatus?.deliveredTo ?? [],
              isRead: true,
              readBy: [...currentReadBy, data.userId],
              myStatus: message.deliveryStatus?.myStatus
            }
          });
          onStateUpdateRef.current({ messages: messageUtils.getMessages() });
        }
      }
    },

    handleConnect: () => {
      isConnected.value = true;
    },

    handleDisconnect: () => {
      isConnected.value = false;
    },

    handleReconnect: () => {
      isConnected.value = true;
      if (socket && conversationIdRef.current) {
        socket.emit('joinConversation', { conversationId: conversationIdRef.current });
      }
    }
  }), [messageUtils]);

  // Socket setup effect - MINIMAL dependencies
  useEffect(() => {
    if (!socket || isDestroyedRef.current) return;
    const handleNewMessage = (message: Message) => {
      eventHandlers.handleNewMessage(message);
    };
    const handleMessageDelivered = (data: any) => {
      if (data.conversationId === conversationId) {
        eventHandlers.handleMessageDelivered(data);
      }
    };

    const handleMessageRead = (data: any) => {
      if (data.conversationId === conversationId) {
        eventHandlers.handleMessageRead(data);
      }
    };

    const handleConnect = () => {
      eventHandlers.handleConnect();
    };

    const handleDisconnect = () => {
      eventHandlers.handleDisconnect();
    };

    const handleReconnect = () => {
      eventHandlers.handleReconnect();
    };

    // Store handler references for cleanup
    handlersRef.current = {
      handleNewMessage,
      handleMessageDelivered,
      handleMessageRead,
      handleConnect,
      handleDisconnect,
      handleReconnect
    };

    // Register listeners
    socket.on('newMessage', handleNewMessage);
    socket.on('messageDelivered', handleMessageDelivered);
    socket.on('messageRead', handleMessageRead);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('reconnect', handleReconnect);

    // Join conversation
    socket.emit('joinConversation', { conversationId });

    // Cleanup function
    return () => {
      const handlers = handlersRef.current;
      if (handlers.handleNewMessage) {
        socket.off('newMessage', handlers.handleNewMessage);
      }
      if (handlers.handleMessageDelivered) {
        socket.off('messageDelivered', handlers.handleMessageDelivered);
      }
      if (handlers.handleMessageRead) {
        socket.off('messageRead', handlers.handleMessageRead);
      }
      if (handlers.handleConnect) {
        socket.off('connect', handlers.handleConnect);
      }
      if (handlers.handleDisconnect) {
        socket.off('disconnect', handlers.handleDisconnect);
      }
      if (handlers.handleReconnect) {
        socket.off('reconnect', handlers.handleReconnect);
      }
      
      socket.emit('leaveConversation', { conversationId });
    };
  }, [socket, conversationId, eventHandlers]);

  // Initialize chat data - separate effect
  useEffect(() => {
    const initializeChat = async () => {
      try {
        const { messages, hasMore, nextCursor } = await conversationApi.getMessages(conversationId);

        InteractionManager.runAfterInteractions(() => {
          messageUtils.addMessages(messages.reverse());
          onStateUpdateRef.current({
            messages: messageUtils.getMessages(),
            hasMore,
            nextCursor,
            initialLoading: false
          });
        });
      } catch (error) {
        console.error('[useChatManager] Initialization failed:', error);
        onStateUpdateRef.current({
          initialLoading: false,
          error: 'Failed to load chat history'
        });
      }
    };

    initializeChat();
  }, [conversationId, messageUtils]);

  // Public API methods - stable references
  const api = useMemo(() => ({
    loadMoreMessages: async (): Promise<{ success: boolean; error?: string }> => {
      if (isDestroyedRef.current) return { success: false, error: 'Hook destroyed' };

      try {
        const { messages, hasMore, nextCursor } = await conversationApi.getMessages(
          conversationIdRef.current,
          messageCount.value
        );

        InteractionManager.runAfterInteractions(() => {
          messageUtils.addMessages(messages.reverse());
          onStateUpdateRef.current({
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
    },

    sendMessage: async (content: string, messageType: string = 'TEXT'): Promise<boolean> => {
      if (isDestroyedRef.current || !content.trim()) return false;

      try {
        const clientMessageId = uuid.v4() as string;

        if (socket) {
          const optimisticMessage: Message = {
            id: clientMessageId,
            content: content.trim(),
            senderId: currentUserIdRef.current,
            conversationId: conversationIdRef.current,
            createdAt: new Date().toISOString(),
            type: messageType,
            clientMessageId,
            sender: {
              id: currentUserIdRef.current,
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

          messageUtils.addMessage(optimisticMessage);
          onStateUpdateRef.current({ messages: messageUtils.getMessages() });

          socket.emit('sendMessage', {
            conversationId: conversationIdRef.current,
            senderId: currentUserIdRef.current,
            content: content.trim(),
            messageType,
            clientMessageId,
          });

          return true;
        } else {
          const sentMsg = await conversationApi.sendMessage(conversationIdRef.current, content.trim(), messageType, clientMessageId);
          messageUtils.addMessage(sentMsg);
          onStateUpdateRef.current({ messages: messageUtils.getMessages() });
          return true;
        }
      } catch (error) {
        console.error('[useChatManager] Send message failed:', error);
        return false;
      }
    },

    emitDeliveryStatus: (clientMessageId: string) => {
      if (!clientMessageId || typeof clientMessageId !== 'string') {
        console.warn('[emitDeliveryStatus] Invalid clientMessageId:', clientMessageId);
        return;
      }
      if (socket) {
        socket.emit('messageDelivered', { clientMessageId, conversationId: conversationIdRef.current });
      }
    },

    emitReadStatus: (clientMessageId: string) => {
      if (!clientMessageId || typeof clientMessageId !== 'string') {
        console.warn('[emitReadStatus] Invalid clientMessageId:', clientMessageId);
        return;
      }
      if (socket) {
        socket.emit('messageRead', { clientMessageId, conversationId: conversationIdRef.current });
      }
    },

    processMessageStatuses: () => {
      if (isDestroyedRef.current) return;
      const recentMessages = messageUtils.getRecentMessages(50);
      recentMessages.forEach(msg => {
        if (msg.senderId !== currentUserIdRef.current) {
          const deliveredTo = msg.deliveryStatus?.deliveredTo || [];
          const readBy = msg.deliveryStatus?.readBy || [];
          const isDelivered = msg.deliveryStatus?.isDelivered ?? false;
          const isRead = msg.deliveryStatus?.isRead ?? false;
          const myStatus = msg.deliveryStatus?.myStatus;

          if (msg.clientMessageId && typeof msg.clientMessageId === 'string' && !deliveredTo.includes(currentUserIdRef.current) && !readBy.includes(currentUserIdRef.current)) {
            api.emitDeliveryStatus(msg.clientMessageId);
            messageUtils.updateMessage(msg.clientMessageId, {
              deliveryStatus: {
                isDelivered: true,
                deliveredTo: [...deliveredTo, currentUserIdRef.current],
                isRead,
                readBy,
                myStatus
              }
            });
          }

          if (msg.clientMessageId && typeof msg.clientMessageId === 'string' && !readBy.includes(currentUserIdRef.current)) {
            api.emitReadStatus(msg.clientMessageId);
            messageUtils.updateMessage(msg.clientMessageId, {
              deliveryStatus: {
                isDelivered,
                deliveredTo,
                isRead: true,
                readBy: [...readBy, currentUserIdRef.current],
                myStatus
              }
            });
          }
        }
      });
    },

    getProcessedMessages: (messages?: Message[]) => {
      const msgs = messages || messageUtils.getMessages();
      return processMessagesWithDates(msgs);
    },

    getMessages: messageUtils.getMessages,
    getMessageCount: () => messageCount.value,
    isConnected: () => isConnected.value,

    getMemoryStats: () => ({
      messageCount: messageCount.value,
      bufferSize: deliveryBufferRef.current.size
    })
  }), [messageUtils]);

  // Cleanup effect
  useEffect(() => {
    return () => {
      isDestroyedRef.current = true;
      messageUtils.clear();
      deliveryBufferRef.current.clear();
    };
  }, [messageUtils]);

  return api;
}