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

// Simple preflight to trigger default browser prompt without custom UI
async function preflight(kind: 'audio' | 'video'): Promise<boolean> {
  try {
    const constraints = kind === 'audio' ? { audio: true, video: false } : { audio: true, video: true };
    const stream = await navigator.mediaDevices.getUserMedia(constraints as MediaStreamConstraints);
    stream.getTracks().forEach(t => t.stop());
    return true;
  } catch {
    return false;
  }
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
    if (!user) { setError('User not authenticated'); return null; }

    // Trigger default browser permission prompt; if denied, abort
    const ok = await preflight(callType);
    if (!ok) { setError('Permissions denied'); return null; }

    setIsLoading(true); setError(null);
    try {
      const callId = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const response = await callApi.createCall({ callId, callType, participantIds, conversationId });
      const participants: CallParticipant[] = [{
        id: 0,
        userId: user.id,
        callSessionId: response.sessionId,
        role: 'OWNER',
        joinedAt: new Date().toISOString(),
        user: { id: user.id, name: user.name, email: user.email, profilePicture: user.profilePicture },
      }];
      joinCall(callId, callType, participants);
      setTimeout(async () => {
        try {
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
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to initiate call');
      return null;
    } finally { setIsLoading(false); }
  }, [user, joinCall, updateCallStatus, leaveCall]);

  // Join an existing call
  const joinExistingCall = useCallback(async (callId: string, callType: 'audio' | 'video') => {
    setIsLoading(true); setError(null);
    try {
      await callApi.getOrCreateStreamCall(callType, callId);
      const ok = await preflight(callType);
      if (!ok) throw new Error('Permissions denied');

      if (user) { try { await callApi.addParticipants({ callId, userIds: [user.id] }); } catch {} }
      const session = await callApi.getCallSession(callId);
      joinCall(callId, callType, session.participants);
      updateCallStatus('ONGOING');
      try { await callApi.updateCallStatus({ callId, status: 'ONGOING' }); } catch {}
      return session;
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to join call');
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

    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to end call';
      setError(errorMessage);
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

    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to add participants';
      setError(errorMessage);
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
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to fetch call logs';
      setError(errorMessage);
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
      
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to delete call log';
      setError(errorMessage);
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
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to fetch call stats';
      setError(errorMessage);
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
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to get Stream token';
      setError(errorMessage);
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
      await call.join({ create: true });
      try {
        if (wantsVideo) { await call.microphone.enable(); await call.camera.enable(); }
        else { await call.microphone.enable(); try { await call.camera.disable(); } catch {} }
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
