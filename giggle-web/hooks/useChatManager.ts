import { useEffect, useRef, useCallback, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { conversationApi } from '@/api/conversationApi';
import { processMessagesWithDates } from '@/utils/chatHelper';

interface DeliveryStatus {
  isDelivered: boolean;
  deliveredTo: number[];
  isRead: boolean;
  readBy: number[];
  myStatus?: string;
}

interface MessageSender {
  id: number;
  name: string;
  username?: string;
  profilePicture?: string;
}

export interface Message {
  id: number | string;
  content: string;
  senderId: number;
  conversationId: number;
  createdAt: string;
  type: string;
  clientMessageId?: string;
  sender?: MessageSender;
  deliveryStatus?: DeliveryStatus;
  tempId?: number; // For optimistic messages with string IDs
  showDateHeader?: boolean; // Added by processMessagesWithDates
  dateHeaderText?: string; // Added by processMessagesWithDates
}

interface ChatState {
  messages: Message[];
  hasMore?: boolean;
  nextCursor?: number;
  initialLoading?: boolean;
  loadingMore?: boolean;
  error?: string;
}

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

  // Validate inputs
  console.log('[useChatManager] Initializing with:', { 
    socketConnected: socket?.connected, 
    conversationId, 
    currentUserId,
    socketExists: !!socket 
  });

  if (!conversationId || conversationId <= 0) {
    console.warn('[useChatManager] Invalid conversationId:', conversationId);
  }

  if (!currentUserId || currentUserId <= 0) {
    console.warn('[useChatManager] Invalid currentUserId:', currentUserId);
  }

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
      console.log('[handleNewMessage] Received message:', { 
        id: message.id, 
        clientMessageId: message.clientMessageId, 
        conversationId: message.conversationId,
        targetConversationId: conversationIdRef.current,
        senderId: message.senderId 
      });
      
      // Only handle messages for THIS conversation
      if (isDestroyedRef.current || message.conversationId !== conversationIdRef.current) {
        console.log('[handleNewMessage] Ignoring message for different conversation');
        return;
      }

      setTimeout(() => {
        const existingMessages = messageUtils.getMessages();

        let optimisticMsg = null;
        if (message.clientMessageId) {
          optimisticMsg = existingMessages.find(
            msg => msg.clientMessageId && msg.clientMessageId === message.clientMessageId
          );
          console.log('[handleNewMessage] Found optimistic message:', !!optimisticMsg);
        }

        if (optimisticMsg) {
          console.log('[handleNewMessage] Updating optimistic message with real data');
          messageUtils.updateMessage(optimisticMsg.id, message);
        } else {
          console.log('[handleNewMessage] Adding new message to state');
          messageUtils.addMessage(message);
        }

        // Handle buffered delivery events
        if (typeof message.id === 'number') {
          const bufferedEvent = deliveryBufferRef.current.get(message.id);
          if (bufferedEvent) {
            console.log('[handleNewMessage] Processing buffered delivery event');
            eventHandlers.handleMessageDelivered(bufferedEvent);
            deliveryBufferRef.current.delete(message.id);
          }
        }

        onStateUpdateRef.current({ messages: messageUtils.getMessages() });
      }, 0);
    },

    handleMessageDelivered: (data: { messageId: number; clientMessageId?: string; userId: number; deliveredAt: string; conversationId: number }) => {
      console.log('[handleMessageDelivered] Received delivery data:', data);
      
      if (isDestroyedRef.current || data.conversationId !== conversationIdRef.current) {
        console.log('[handleMessageDelivered] Ignoring delivery for different conversation');
        return;
      }

      let message = undefined;
      if (typeof data.messageId === 'number') {
        message = messageUtils.findMessage(data.messageId);
      }
      if (!message && data.clientMessageId) {
        console.log('[handleMessageDelivered] Searching by clientMessageId:', data.clientMessageId);
        // Try to find by clientMessageId (for optimistic messages)
        const allMessages = messageUtils.getMessages();
        message = allMessages.find(msg => msg.clientMessageId === data.clientMessageId);
      }
      
      if (message) {
        console.log('[handleMessageDelivered] Found message to update delivery status');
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
        console.log('[handleMessageDelivered] Message not found, buffering delivery event');
        deliveryBufferRef.current.set(data.messageId, data);
      }
    },

    handleMessageRead: (data: { clientMessageId: string; userId: number; readAt: string; conversationId: number }) => {
      console.log('[handleMessageRead] Received read data:', data);
      
      if (isDestroyedRef.current || data.conversationId !== conversationIdRef.current) {
        console.log('[handleMessageRead] Ignoring read status for different conversation');
        return;
      }

      if (!data.clientMessageId) {
        console.warn('[handleMessageRead] No clientMessageId provided');
        return;
      }

      const existingMessages = messageUtils.getMessages();
      const message = existingMessages.find(
        msg => msg.clientMessageId && msg.clientMessageId === data.clientMessageId
      );

      if (message) {
        console.log('[handleMessageRead] Found message to update read status');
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
      } else {
        console.log('[handleMessageRead] Message not found for clientMessageId:', data.clientMessageId);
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
    
    console.log('[useChatManager] Setting up socket listeners for conversation:', conversationId);
    
    const handleNewMessage = (message: Message) => {
      console.log('[useChatManager] Received newMessage:', message);
      eventHandlers.handleNewMessage(message);
    };
    const handleMessageDelivered = (data: any) => {
      console.log('[useChatManager] Received messageDelivered:', data);
      if (data.conversationId === conversationId) {
        eventHandlers.handleMessageDelivered(data);
      }
    };

    const handleMessageRead = (data: any) => {
      console.log('[useChatManager] Received messageRead:', data);
      if (data.conversationId === conversationId) {
        eventHandlers.handleMessageRead(data);
      }
    };

    const handleConnect = () => {
      console.log('[useChatManager] Socket connected');
      eventHandlers.handleConnect();
    };

    const handleDisconnect = () => {
      console.log('[useChatManager] Socket disconnected');
      eventHandlers.handleDisconnect();
    };

    const handleReconnect = () => {
      console.log('[useChatManager] Socket reconnected');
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
    console.log('[useChatManager] Joining conversation:', conversationId);
    socket.emit('joinConversation', { conversationId });

    // Cleanup function
    return () => {
      console.log('[useChatManager] Cleaning up socket listeners');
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
      console.log('[useChatManager] Initializing chat for conversation:', conversationId);
      try {
        const { messages, hasMore, nextCursor } = await conversationApi.getMessages(conversationId);
        console.log('[useChatManager] Loaded messages:', { count: messages.length, hasMore, nextCursor });

        setTimeout(() => {
          messageUtils.addMessages(messages.reverse());
          console.log('[useChatManager] Messages added to state:', messageUtils.getMessages().length);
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
      if (isDestroyedRef.current || !content.trim()) return false;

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
        console.log('[useChatManager] Generated clientMessageId:', clientMessageId, 'Type:', typeof clientMessageId, 'Length:', clientMessageId.length);
        console.log('[useChatManager] Sending message:', { 
          content: content.trim(), 
          clientMessageId, 
          conversationId: conversationIdRef.current,
          senderId: currentUserIdRef.current,
          messageType,
          socketConnected: socket?.connected 
        });

        if (socket && socket.connected) {
          console.log('[useChatManager] Socket available and connected, emitting sendMessage');
          
          const messagePayload = {
            conversationId: conversationIdRef.current,
            senderId: currentUserIdRef.current,
            content: content.trim(),
            messageType,
            clientMessageId,
          };
          
          console.log('[useChatManager] Socket payload being sent:', JSON.stringify(messagePayload, null, 2));
          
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

          socket.emit('sendMessage', messagePayload);
          console.log('[useChatManager] Message emitted to socket successfully');

          return true;
        } else {
          console.log('[useChatManager] No socket or not connected, using API');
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
      if (!clientMessageId || typeof clientMessageId !== 'string' || clientMessageId.trim() === '') {
        console.warn('[emitDeliveryStatus] Invalid clientMessageId:', clientMessageId);
        return;
      }
      if (socket && socket.connected) {
        console.log('[emitDeliveryStatus] Emitting delivery status for:', clientMessageId);
        socket.emit('messageDelivered', { clientMessageId: clientMessageId.trim(), conversationId: conversationIdRef.current });
      } else {
        console.warn('[emitDeliveryStatus] Socket not connected');
      }
    },

    emitReadStatus: (clientMessageId: string) => {
      if (!clientMessageId || typeof clientMessageId !== 'string' || clientMessageId.trim() === '') {
        console.warn('[emitReadStatus] Invalid clientMessageId:', clientMessageId);
        return;
      }
      if (socket && socket.connected) {
        console.log('[emitReadStatus] Emitting read status for:', clientMessageId);
        socket.emit('messageRead', { clientMessageId: clientMessageId.trim(), conversationId: conversationIdRef.current });
      } else {
        console.warn('[emitReadStatus] Socket not connected');
      }
    },

    processMessageStatuses: () => {
      if (isDestroyedRef.current) return;
      const recentMessages = messageUtils.getRecentMessages(50);
      console.log('[processMessageStatuses] Processing statuses for', recentMessages.length, 'messages');
      
      recentMessages.forEach(msg => {
        // Skip messages without valid clientMessageId
        if (!msg.clientMessageId || typeof msg.clientMessageId !== 'string' || msg.clientMessageId.trim() === '') {
          console.log('[processMessageStatuses] Skipping message without valid clientMessageId:', msg.id);
          return;
        }
        
        if (msg.senderId !== currentUserIdRef.current) {
          const deliveredTo = msg.deliveryStatus?.deliveredTo || [];
          const readBy = msg.deliveryStatus?.readBy || [];
          const isDelivered = msg.deliveryStatus?.isDelivered ?? false;
          const isRead = msg.deliveryStatus?.isRead ?? false;
          const myStatus = msg.deliveryStatus?.myStatus;

          if (!deliveredTo.includes(currentUserIdRef.current) && !readBy.includes(currentUserIdRef.current)) {
            console.log('[processMessageStatuses] Emitting delivery status for message:', msg.clientMessageId);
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

          if (!readBy.includes(currentUserIdRef.current)) {
            console.log('[processMessageStatuses] Emitting read status for message:', msg.clientMessageId);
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
    getMessageCount: () => messagesRef.current.size,

    getMemoryStats: () => ({
      messageCount: messagesRef.current.size,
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
