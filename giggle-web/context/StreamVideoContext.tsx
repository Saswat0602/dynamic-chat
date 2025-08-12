'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { StreamVideo, StreamVideoClient } from '@stream-io/video-react-sdk';
import '@stream-io/video-react-sdk/dist/css/styles.css';
import { useAuth } from '@/hooks/useAuth';
import { callApi } from '@/api/callApi';

interface StreamVideoContextValue {
  client: StreamVideoClient | null;
}

const Ctx = createContext<StreamVideoContextValue | undefined>(undefined);

export const StreamVideoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [client, setClient] = useState<StreamVideoClient | null>(null);

  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      if (!user) {
        setClient(null);
        return;
      }
      const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY;
      if (!apiKey) {
        console.error('[StreamVideo] Missing NEXT_PUBLIC_STREAM_API_KEY');
        setClient(null);
        return;
      }
      try {
        const { token } = await callApi.getStreamToken();
        if (!isMounted) return;
        const streamClient = new StreamVideoClient({
          apiKey,
          user: {
            id: String(user.id),
            name: user.name || `User ${user.id}`,
            image: user.profilePicture || undefined,
          },
          token,
        });
        setClient(streamClient);
      } catch (e) {
        console.error('[StreamVideo] Failed to init client:', e);
        setClient(null);
      }
    };
    init();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const value = useMemo(() => ({ client }), [client]);

  if (!client) {
    // Render children anyway so the app loads; the call UI will check for client
    return (
      <Ctx.Provider value={value}>{children}</Ctx.Provider>
    );
  }

  return (
    <Ctx.Provider value={value}>
      <StreamVideo client={client}>{children}</StreamVideo>
    </Ctx.Provider>
  );
};

export const useStreamVideo = (): StreamVideoContextValue => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStreamVideo must be used within StreamVideoProvider');
  return ctx;
};
