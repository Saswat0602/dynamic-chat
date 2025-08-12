import api from './api';
import {
  CreateCallRequest,
  CreateCallResponse,
  UpdateCallStatusRequest,
  UpdateCallStatusResponse,
  AddParticipantsRequest,
  AddParticipantsResponse,
  GetCallLogsRequest,
  GetCallLogsResponse,
  DeleteCallLogRequest,
  DeleteCallLogResponse,
  StreamTokenResponse,
  CallSession,
} from '../types/callTypes';

export const callApi = {
  // Stream.io token generation
  getStreamToken: async (): Promise<StreamTokenResponse> => {
    try {
      const response = await api.post<StreamTokenResponse>('/stream/token');
      return response.data;
    } catch (error: any) {
      console.error('Failed to get Stream token:', error);
      throw error;
    }
  },

  // Create a new call session
  createCall: async (data: CreateCallRequest): Promise<CreateCallResponse> => {
    try {
      const response = await api.post<CreateCallResponse>('/stream/call/create', data);
      return response.data;
    } catch (error: any) {
      console.error('Failed to create call:', error);
      throw error;
    }
  },

  // Update call status
  updateCallStatus: async (data: UpdateCallStatusRequest): Promise<UpdateCallStatusResponse> => {
    try {
      const response = await api.post<UpdateCallStatusResponse>('/stream/call/status', data);
      return response.data;
    } catch (error: any) {
      console.error('Failed to update call status:', error);
      throw error;
    }
  },

  // Add participants to a call
  addParticipants: async (data: AddParticipantsRequest): Promise<AddParticipantsResponse> => {
    try {
      const response = await api.post<AddParticipantsResponse>('/stream/call/add-participants', data);
      return response.data;
    } catch (error: any) {
      console.error('Failed to add participants:', error);
      throw error;
    }
  },

  // Get or create a Stream call on the server (ensures call exists in Stream)
  getOrCreateStreamCall: async (callType: 'audio'|'video', callId: string): Promise<{ callId: string; callType: string }> => {
    try {
      const response = await api.get(`/stream/call/${callType}/${callId}`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to get or create Stream call:', error);
      throw error;
    }
  },

  // Get call logs for a user
  getCallLogs: async (params: GetCallLogsRequest = {}): Promise<GetCallLogsResponse> => {
    try {
      const queryParams = new URLSearchParams();
      
      if (params.userId) queryParams.append('userId', params.userId.toString());
      if (params.limit) queryParams.append('limit', params.limit.toString());
      if (params.offset) queryParams.append('offset', params.offset.toString());
      if (params.status) queryParams.append('status', params.status);

      const response = await api.get<GetCallLogsResponse>(`/stream/call-logs?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to get call logs:', error);
      throw error;
    }
  },

  // Delete a call log
  deleteCallLog: async (data: DeleteCallLogRequest): Promise<DeleteCallLogResponse> => {
    try {
      const response = await api.delete<DeleteCallLogResponse>(`/stream/call-logs/${data.callId}`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to delete call log:', error);
      throw error;
    }
  },

  // Get call session details
  getCallSession: async (callId: string): Promise<CallSession> => {
    try {
      const response = await api.get<CallSession>(`/stream/call-session/${callId}`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to get call session:', error);
      throw error;
    }
  },

  // Get call statistics for a user
  getCallStats: async (userId?: number): Promise<{
    totalCalls: number;
    totalDuration: number;
    missedCalls: number;
    averageDuration: number;
  }> => {
    try {
      const params = userId ? `?userId=${userId}` : '';
      const response = await api.get(`/stream/call-stats${params}`);
      return response.data;
    } catch (error: any) {
      console.error('Failed to get call stats:', error);
      throw error;
    }
  },

  // Send webhook event (for testing)
  sendWebhook: async (event: any): Promise<{ ok: boolean }> => {
    try {
      const response = await api.post('/stream/webhook', event);
      return response.data;
    } catch (error: any) {
      console.error('Failed to send webhook:', error);
      throw error;
    }
  },
};
