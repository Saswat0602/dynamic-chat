'use client';

import { useState, useCallback } from 'react';
import { useCall } from '../context/CallContext';
import { callApi } from '../api/callApi';
import { 
  CreateCallRequest, 
  CallSession, 
  CallParticipant,
  GetCallLogsRequest,
  GetCallLogsResponse 
} from '../types/callTypes';
import { useAuth } from './useAuth';
import { useStreamVideo } from '@/context/StreamVideoContext';
import { Call as StreamCall } from '@stream-io/video-react-sdk';

// Helpers for safe type narrowing
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// Preflight: for audio calls, avoid gUM to prevent any camera hint UI on some browsers.
async function preflight(kind: 'audio' | 'video'): Promise<boolean> {
  try {
    try {
      const permissionsApi: Permissions | undefined =
        'permissions' in navigator ? (navigator.permissions as Permissions) : undefined;
      if (permissionsApi && permissionsApi.query) {
        const mic = await permissionsApi.query({ name: 'microphone' as PermissionName });
        console.log('[permissions] microphone state:', mic?.state);
        if (kind === 'video') {
          const cam = await permissionsApi.query({ name: 'camera' as PermissionName });
          console.log('[permissions] camera state:', cam?.state);
        }
      }
    } catch (permErr) {
      console.warn('[permissions] Unable to query Permissions API (non-fatal):', permErr);
    }
    if (kind === 'audio') {
      // Skip getUserMedia here; the SDK mic.enable() after join will raise the mic prompt
      console.log('[preflight] Skipping gUM for audio call');
      return true;
    }

    const constraints: MediaStreamConstraints = { audio: true, video: true };
    console.log('[preflight] Requesting media with constraints:', constraints);
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    stream.getTracks().forEach(track => track.stop());
    console.log('[preflight] Permission granted');
    return true;
  } catch (err) {
    console.error('[preflight] Permission request failed:', err);
    return false;
  }
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (isRecord(err) && isRecord(err.response) && isRecord(err.response.data)) {
    const maybeMsg = err.response.data.message;
    if (typeof maybeMsg === 'string') return maybeMsg;
  }
  if (isRecord(err) && typeof err.message === 'string') return err.message;
  return fallback;
}

export const useCallManager = () => {
  const { callState, joinCall, leaveCall, updateCallStatus } = useCall();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [callLogs, setCallLogs] = useState<CallSession[]>([]);
  const [callStats, setCallStats] = useState({
    totalCalls: 0,
    totalDuration: 0,
    missedCalls: 0,
    averageDuration: 0,
  });
  const { client } = useStreamVideo();

  // Initialize a call
  const initiateCall = useCallback(async (
    callType: 'audio' | 'video',
    participantIds: number[],
    conversationId?: number
  ) => {
    console.log('[initiateCall] called with:', { callType, participantIds, conversationId });
    if (!user) { setError('User not authenticated'); console.warn('[initiateCall] Aborting: user not authenticated'); return null; }

    // Trigger default browser permission prompt; if denied, offer retry
    const ok = await preflight(callType);
    if (!ok) {
      setError('Permissions denied');
      if (typeof window !== 'undefined') {
        const wants = callType === 'video' ? 'camera and microphone' : 'microphone';
        const retry = window.confirm(`Access to ${wants} is required to start the call. Retry permission?`);
        console.warn('[initiateCall] First permission attempt failed. User chose retry =', retry);
        if (retry) {
          const second = await preflight(callType);
          if (!second) {
            alert(`Please allow ${wants} in your browser's site settings and try again.`);
            return null;
          }
        } else {
          return null;
        }
      } else {
        return null;
      }
    }

    setIsLoading(true); setError(null);
    try {
      console.log('[initiateCall] Creating call on server...');
      const callId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const response = await callApi.createCall({ callId, callType, participantIds, conversationId });
      console.log('[initiateCall] createCall response:', response);
      const participants: CallParticipant[] = [{
        id: 0,
        userId: user.id,
        callSessionId: response.sessionId,
        role: 'OWNER',
        joinedAt: new Date().toISOString(),
        user: { id: user.id, name: user.name, email: user.email, profilePicture: user.profilePicture },
      }];
      joinCall(callId, callType, participants);
      console.log('[initiateCall] Local state updated, call overlay should open');
      setTimeout(async () => {
        try {
          console.log('[initiateCall] 60s timeout reached, checking participants...');
          const session = await callApi.getCallSession(callId);
          const onlyOwner = session.participants.filter(p => !!p.joinedAt).length <= 1;
          if (onlyOwner && (session.status === 'RINGING' || session.status === 'ONGOING')) {
            await callApi.updateCallStatus({ callId, status: 'MISSED' });
            updateCallStatus('MISSED');
            leaveCall();
          }
        } catch {}
      }, 60000);
      return response;
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to initiate call'));
      console.error('[initiateCall] Failed:', err);
      return null;
    } finally { setIsLoading(false); }
  }, [user, joinCall, updateCallStatus, leaveCall]);

  // Join an existing call
  const joinExistingCall = useCallback(async (callId: string, callType: 'audio' | 'video') => {
    setIsLoading(true); setError(null);
    try {
      // Preflight FIRST so user sees the correct prompt on accept
      const ok = await preflight(callType);
      if (!ok) {
        if (typeof window !== 'undefined') {
          const wants = callType === 'video' ? 'camera and microphone' : 'microphone';
          const retry = window.confirm(`Access to ${wants} is required to join the call. Retry permission?`);
          console.warn('[joinExistingCall] First permission attempt failed. User chose retry =', retry);
          if (retry) {
            const second = await preflight(callType);
            if (!second) throw new Error('Permissions denied');
          } else {
            throw new Error('Permissions denied');
          }
        } else {
          throw new Error('Permissions denied');
        }
      }

      console.log('[joinExistingCall] Ensuring Stream call exists:', { callId, callType });
      try {
        await callApi.getOrCreateStreamCall(callType, callId);
      } catch (e) {
        // Don't block the user from joining if backend readiness check fails
        console.warn('[joinExistingCall] getOrCreateStreamCall failed, continuing anyway:', e);
      }

      if (user) { try { await callApi.addParticipants({ callId, userIds: [user.id] }); } catch {} }
      const session = await callApi.getCallSession(callId);
      joinCall(callId, callType, session.participants);
      updateCallStatus('ONGOING');
      try { await callApi.updateCallStatus({ callId, status: 'ONGOING' }); } catch (e) { console.warn('[joinExistingCall] updateCallStatus warning:', e); }
      return session;
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to join call'));
      console.error('[joinExistingCall] Failed:', err);
      return null;
    } finally { setIsLoading(false); }
  }, [joinCall, updateCallStatus, user]);

  // End the current call
  const endCall = useCallback(async () => {
    if (!callState.callId) {
      setError('No active call to end');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await callApi.updateCallStatus({
        callId: callState.callId,
        status: 'ENDED',
      });

      // Update local state
      updateCallStatus('ENDED');
      
      // Leave call after a short delay
      setTimeout(() => {
        leaveCall();
      }, 1000);

    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to end call'));
    } finally {
      setIsLoading(false);
    }
  }, [callState.callId, updateCallStatus, leaveCall]);

  // Add participants to the current call
  const addParticipantsToCall = useCallback(async (userIds: number[]) => {
    if (!callState.callId) {
      setError('No active call');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await callApi.addParticipants({
        callId: callState.callId,
        userIds,
      });

      // Refresh call session to get updated participants
      const session = await callApi.getCallSession(callState.callId);
      
      // Update participants in context
      session.participants.forEach(participant => {
        // This would need to be implemented in the context
        // For now, we'll just update the status
        updateCallStatus('ONGOING');
      });

    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to add participants'));
    } finally {
      setIsLoading(false);
    }
  }, [callState.callId, updateCallStatus]);

  // Get call logs
  const fetchCallLogs = useCallback(async (params: GetCallLogsRequest = {}) => {
    setIsLoading(true);
    setError(null);

    try {
      const response: GetCallLogsResponse = await callApi.getCallLogs(params);
      setCallLogs(response.calls);
      return response;
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to fetch call logs'));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Delete a call log
  const deleteCallLog = useCallback(async (callId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      await callApi.deleteCallLog({ callId });
      
      // Remove from local state
      setCallLogs(prev => prev.filter(call => call.callId !== callId));
      
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete call log'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get call statistics
  const fetchCallStats = useCallback(async (userId?: number) => {
    setIsLoading(true);
    setError(null);

    try {
      const stats = await callApi.getCallStats(userId);
      setCallStats(stats);
      return stats;
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to fetch call stats'));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get Stream token
  const getStreamToken = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await callApi.getStreamToken();
      return response.token;
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to get Stream token'));
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const joinStreamRoom = useCallback(async (callType: 'audio'|'video', callId: string): Promise<StreamCall | null> => {
    if (!client) { console.warn('[useCallManager] Stream client not ready'); return null; }
    try {
      const wantsVideo = callType === 'video';
      const call = client.call('default', callId);
      // Join room. Avoid camera prompts for audio-only calls by passing flags (runtime supported)
      // @ts-expect-error - SDK accepts these at runtime
      await call.join({ create: true, audio: true, video: wantsVideo ? true : false });
      try {
        // Enable mic always; enable camera only for video calls
        await call.microphone.enable();
        if (wantsVideo) { await call.camera.enable(); }
      } catch (mediaErr) { console.warn('[useCallManager] Media track setup warning:', mediaErr); }
      console.log('[useCallManager] Successfully joined Stream room:', callId);
      return call;
    } catch (error) { console.error('[useCallManager] Failed to join Stream room:', error); return null; }
  }, [client]);

  const leaveStreamRoom = useCallback(async (call: StreamCall | null) => {
    try { await call?.leave(); } catch {}
  }, []);

  return {
    // State
    callState,
    isLoading,
    error,
    callLogs,
    callStats,
    
    // Actions
    initiateCall,
    joinExistingCall,
    endCall,
    addParticipantsToCall,
    fetchCallLogs,
    deleteCallLog,
    fetchCallStats,
    getStreamToken,
    clearError,
    
    // Context actions
    leaveCall,
    updateCallStatus,
    joinStreamRoom,
    leaveStreamRoom,
  };
};
