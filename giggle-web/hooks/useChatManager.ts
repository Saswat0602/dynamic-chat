import { useEffect, useRef, useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { conversationApi } from '@/api/conversationApi';
import { processMessagesWithDates } from '@/utils/chatHelper';
import { Message, ChatState } from '@/types/chatScreenTypes';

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
  const prevConversationId = conversationIdRef.current;
  const prevCurrentUserId = currentUserIdRef.current;
  
  currentUserIdRef.current = currentUserId;
  conversationIdRef.current = conversationId;
  onStateUpdateRef.current = onStateUpdate;

  // Reset destroyed flag if conversation or user changed
  if (prevConversationId !== conversationId || prevCurrentUserId !== currentUserId) {
    console.log('🔄 [useChatManager] Conversation or user changed, resetting destroyed flag');
    isDestroyedRef.current = false;
  }

  // Stable message utilities (no dependencies)
  const messageUtils = useMemo(() => ({
    addMessage: (message: Message) => {
      if (typeof message.id === 'number') {
        messagesRef.current.set(message.id, message);
      } else if (typeof message.id === 'string') {
        // For optimistic messages with string IDs, create a temporary numeric ID
        const tempNumericId = -Date.now(); // Negative to avoid conflicts with real IDs
        messagesRef.current.set(tempNumericId, { ...message, tempId: tempNumericId });
      }
    },

    addMessages: (messages: Message[]) => {
      messages.forEach(msg => {
        if (typeof msg.id === 'number') {
          messagesRef.current.set(msg.id, msg);
        } else if (typeof msg.id === 'string') {
          // For optimistic messages with string IDs, create a temporary numeric ID
          const tempNumericId = -Date.now() - Math.random(); // Negative to avoid conflicts
          messagesRef.current.set(tempNumericId, { ...msg, tempId: tempNumericId });
        }
      });
    },

    updateMessage: (messageId: number | string, updates: Partial<Message>) => {
      if (typeof messageId === 'number') {
        const existing = messagesRef.current.get(messageId);
        if (existing) {
          messagesRef.current.set(messageId, { ...existing, ...updates });
        }
      } else if (typeof messageId === 'string') {
        // Find by clientMessageId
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
      } else if (typeof messageId === 'string') {
        // Find by clientMessageId
        for (const [key, msg] of messagesRef.current.entries()) {
          if (msg.clientMessageId === messageId) {
            return msg;
          }
        }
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
    }
  }), []);

  // Stable event handlers using refs to avoid stale closures
  const eventHandlers = useMemo(() => ({
    handleNewMessage: (message: Message) => {
      // Only handle messages for THIS conversation
      if (isDestroyedRef.current || message.conversationId !== conversationIdRef.current) {
        return;
      }

      // Use setTimeout to ensure UI updates happen after current execution
      setTimeout(() => {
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
      }, 0);
    },

    handleMessageDelivered: (data: { messageId: number; clientMessageId?: string; userId: number; deliveredAt: string; conversationId: number }) => {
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
      console.log('Chat socket connected');
    },

    handleDisconnect: () => {
      console.log('Chat socket disconnected');
    },

    handleReconnect: () => {
      console.log('Chat socket reconnected');
      if (socket && conversationIdRef.current) {
        socket.emit('joinConversation', { conversationId: conversationIdRef.current });
      }
    }
  }), [messageUtils]);

  // Socket setup effect - MINIMAL dependencies
  useEffect(() => {
    if (!socket || isDestroyedRef.current) {
      console.log('[useChatManager] No socket or destroyed, skipping setup');
      return;
    }

    if (!conversationId || conversationId <= 0) {
      console.log('[useChatManager] Invalid conversationId:', conversationId, 'skipping setup');
      return;
    }

    console.log('🔌 [useChatManager] Setting up socket listeners for conversation:', conversationId);

    const handleNewMessage = (message: Message) => {
      console.log('📨 [useChatManager] Received new message:', {
        messageId: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        content: message.content?.substring(0, 50) + '...'
      });
      eventHandlers.handleNewMessage(message);
    };
    
    const handleMessageDelivered = (data: any) => {
      console.log('✅ [useChatManager] Message delivered event:', data);
      if (data.conversationId === conversationId) {
        eventHandlers.handleMessageDelivered(data);
      }
    };

    const handleMessageRead = (data: any) => {
      console.log('👁️ [useChatManager] Message read event:', data);
      if (data.conversationId === conversationId) {
        eventHandlers.handleMessageRead(data);
      }
    };

    const handleConnect = () => {
      console.log('🔌 [useChatManager] Socket connected for conversation:', conversationId);
      eventHandlers.handleConnect();
    };

    const handleDisconnect = () => {
      console.log('🔌 [useChatManager] Socket disconnected for conversation:', conversationId);
      eventHandlers.handleDisconnect();
    };

    const handleReconnect = () => {
      console.log('🔌 [useChatManager] Socket reconnected for conversation:', conversationId);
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
    console.log('🔌 [useChatManager] Joining conversation:', conversationId);
    socket.emit('joinConversation', { conversationId });

    return () => {
      console.log('🔌 [useChatManager] Cleaning up socket listeners for conversation:', conversationId);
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

      console.log('🔌 [useChatManager] Leaving conversation:', conversationId);
      socket.emit('leaveConversation', { conversationId });
    };
  }, [socket, conversationId, eventHandlers]);

  // Initialize chat data - separate effect
  useEffect(() => {
    const initializeChat = async () => {
      try {
        const { messages, hasMore, nextCursor } = await conversationApi.getMessages(conversationId);

        setTimeout(() => {
          messageUtils.addMessages(messages.reverse());
          onStateUpdateRef.current({
            messages: messageUtils.getMessages(),
            hasMore,
            nextCursor,
            initialLoading: false
          });
        }, 0);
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
        const messageCount = messagesRef.current.size;
        const { messages, hasMore, nextCursor } = await conversationApi.getMessages(
          conversationIdRef.current,
          messageCount
        );

        setTimeout(() => {
          messageUtils.addMessages(messages.reverse());
          onStateUpdateRef.current({
            messages: messageUtils.getMessages(),
            hasMore,
            nextCursor,
            loadingMore: false
          });
        }, 0);

        return { success: true };
      } catch (error) {
        console.error('[useChatManager] Load more failed:', error);
        return { success: false, error: 'Failed to load messages' };
      }
    },

    sendMessage: async (content: string, messageType: string = 'TEXT'): Promise<boolean> => {
      console.log('📤 [useChatManager] sendMessage called with:', { content, messageType });
      console.log('📤 [useChatManager] Hook state:', {
        isDestroyed: isDestroyedRef.current,
        conversationId: conversationIdRef.current,
        currentUserId: currentUserIdRef.current
      });
      
      if (isDestroyedRef.current) {
        console.error('[useChatManager] Hook is destroyed, cannot send message');
        return false;
      }
      
      if (!content.trim()) {
        console.error('[useChatManager] Empty content, cannot send message');
        return false;
      }

      if (!conversationIdRef.current || conversationIdRef.current <= 0) {
        console.error('[useChatManager] Cannot send message: invalid conversationId:', conversationIdRef.current);
        return false;
      }

      if (!currentUserIdRef.current || currentUserIdRef.current <= 0) {
        console.error('[useChatManager] Cannot send message: invalid currentUserId:', currentUserIdRef.current);
        return false;
      }

      try {
        const clientMessageId = uuidv4();
        console.log('📤 [useChatManager] Attempting to send message:', {
          conversationId: conversationIdRef.current,
          senderId: currentUserIdRef.current,
          content: content.trim(),
          messageType,
          clientMessageId,
          socketConnected: socket?.connected,
          socketId: socket?.id
        });

        if (socket && socket.connected) {
          console.log('📤 [useChatManager] Using socket to send message');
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

          console.log('📤 [useChatManager] Emitting sendMessage via socket');
          socket.emit('sendMessage', {
            conversationId: conversationIdRef.current,
            senderId: currentUserIdRef.current,
            content: content.trim(),
            messageType,
            clientMessageId,
          });

          console.log('📤 [useChatManager] Message sent successfully via socket');
          return true;
        } else {
          console.log('📤 [useChatManager] Socket not connected, falling back to API call');
          const sentMsg = await conversationApi.sendMessage(conversationIdRef.current, content.trim(), messageType, clientMessageId);
          messageUtils.addMessage(sentMsg);
          onStateUpdateRef.current({ messages: messageUtils.getMessages() });
          console.log('📤 [useChatManager] Message sent successfully via API');
          return true;
        }
      } catch (error) {
        console.error('[useChatManager] Send message failed:', error);
        console.error('[useChatManager] Error details:', {
          message: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
          conversationId: conversationIdRef.current,
          senderId: currentUserIdRef.current,
          socketConnected: socket?.connected,
          socketId: socket?.id
        });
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



    getMessages: messageUtils.getMessages,
    getMessageCount: () => messagesRef.current.size,

    getMemoryStats: () => ({
      messageCount: messagesRef.current.size,
      bufferSize: deliveryBufferRef.current.size
    })
  }), [messageUtils]);

  // Cleanup effect - only run when the hook is actually unmounting
  useEffect(() => {
    return () => {
      console.log('🧹 [useChatManager] Hook cleanup for conversation:', conversationId);
      isDestroyedRef.current = true;
      messageUtils.clear();
      deliveryBufferRef.current.clear();
    };
  }, []); // Empty dependency array - only run on unmount

  return api;
}
