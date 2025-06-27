import { useEffect, useState, useCallback } from 'react';
import api from '../api/api';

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
}

export function useUserConversations() {
  const [data, setData] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<null | Error>(null);

  const fetchConversations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/conversations');
      const conversations = response.data || [];
      // Map API data to Chat type
      const mapped = conversations.map((conv: any) => ({
        id: conv.id,
        name: conv.isGroup ? conv.name : (conv.participants?.find((p: any) => !p.isSelf)?.name || 'Unknown'),
        lastMessage: conv.lastMessage?.content || '',
        lastMessageObj: conv.lastMessage || null,
        time: conv.lastMessage?.createdAt ? new Date(conv.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        unread: conv.unread || 0,
        avatar: conv.isGroup ? conv.icon : (conv.participants?.find((p: any) => !p.isSelf)?.profilePicture),
        status: 'offline', // You can update this if you have status in API
        type: conv.isGroup ? 'group' : 'personal',
        isGroup: conv.isGroup,
      }));
      setData(mapped);
    } catch (err: any) {
      setError(err);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  return { data, loading, error, refetch: fetchConversations };
} 