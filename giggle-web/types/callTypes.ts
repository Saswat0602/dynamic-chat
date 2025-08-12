export interface CallParticipant {
  id: number;
  userId: number;
  callSessionId: number;
  role: 'OWNER' | 'MEMBER';
  joinedAt: string;
  leftAt?: string;
  user?: {
    id: number;
    name: string;
    email: string;
    profilePicture?: string;
  };
}

export interface CallSession {
  id: number;
  callId: string;
  callType: 'audio' | 'video' | 'default' | 'audio_room';
  createdById: number;
  conversationId?: number;
  status: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED';
  startedAt?: string;
  endedAt?: string;
  createdAt: string;
  updatedAt: string;
  participants: CallParticipant[];
  createdBy?: {
    id: number;
    name: string;
    email: string;
    profilePicture?: string;
  };
}

export interface CreateCallRequest {
  callId: string;
  callType: 'audio' | 'video';
  participantIds: number[];
  conversationId?: number;
}

export interface CreateCallResponse {
  sessionId: number;
  callId: string;
  callType: string;
}

export interface UpdateCallStatusRequest {
  callId: string;
  status: 'ONGOING' | 'ENDED' | 'MISSED';
}

export interface UpdateCallStatusResponse {
  success: boolean;
  data: CallSession | null;
}

export interface AddParticipantsRequest {
  callId: string;
  userIds: number[];
}

export interface AddParticipantsResponse {
  success: boolean;
}

export interface GetCallLogsRequest {
  userId?: number;
  limit?: number;
  offset?: number;
  status?: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED';
}

export interface GetCallLogsResponse {
  calls: CallSession[];
  total: number;
  hasMore: boolean;
}

export interface DeleteCallLogRequest {
  callId: string;
}

export interface DeleteCallLogResponse {
  success: boolean;
  message: string;
}

export interface StreamTokenResponse {
  token: string;
}

export interface CallWebhookEvent {
  type: string;
  call_id?: string;
  call_cid?: string;
  user_id?: string;
  [key: string]: any;
}

// Call UI States
export interface CallState {
  isInCall: boolean;
  callType: 'audio' | 'video' | null;
  callId: string | null;
  participants: CallParticipant[];
  status: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED' | null;
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
}

// Call Actions
export type CallAction = 
  | 'JOIN_CALL'
  | 'LEAVE_CALL'
  | 'MUTE_TOGGLE'
  | 'VIDEO_TOGGLE'
  | 'SCREEN_SHARE_TOGGLE'
  | 'ADD_PARTICIPANT'
  | 'REMOVE_PARTICIPANT'
  | 'UPDATE_STATUS';
