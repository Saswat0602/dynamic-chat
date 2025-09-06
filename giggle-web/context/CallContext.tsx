'use client';

import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { CallState, CallParticipant } from '../types/callTypes';

interface CallContextType {
  callState: CallState;
  dispatch: React.Dispatch<CallReducerAction>;
  joinCall: (callId: string, callType: 'audio' | 'video', participants: CallParticipant[]) => void;
  leaveCall: () => void;
  toggleMute: () => void;
  toggleVideo: () => void;
  toggleScreenShare: () => void;
  updateCallStatus: (status: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED') => void;
  addParticipant: (participant: CallParticipant) => void;
  removeParticipant: (userId: number) => void;
}

const initialState: CallState = {
  isInCall: false,
  callType: null,
  callId: null,
  participants: [],
  status: null,
  isMuted: false,
  // Default to video off until a video call explicitly enables it
  isVideoEnabled: false,
  isScreenSharing: false,
};

type CallReducerAction = 
  | { type: 'JOIN_CALL'; payload: { callId: string; callType: 'audio' | 'video'; participants: CallParticipant[] } }
  | { type: 'LEAVE_CALL' }
  | { type: 'MUTE_TOGGLE' }
  | { type: 'VIDEO_TOGGLE' }
  | { type: 'SCREEN_SHARE_TOGGLE' }
  | { type: 'UPDATE_STATUS'; payload: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED' }
  | { type: 'ADD_PARTICIPANT'; payload: CallParticipant }
  | { type: 'REMOVE_PARTICIPANT'; payload: number };

const callReducer = (state: CallState, action: CallReducerAction): CallState => {
  switch (action.type) {
    case 'JOIN_CALL':
      return {
        ...state,
        isInCall: true,
        callId: action.payload.callId,
        callType: action.payload.callType,
        participants: action.payload.participants,
        status: 'RINGING',
        isMuted: false,
        // Only consider video enabled for video calls
        isVideoEnabled: action.payload.callType === 'video',
        isScreenSharing: false,
      };

    case 'LEAVE_CALL':
      return {
        ...initialState,
      };

    case 'MUTE_TOGGLE':
      return {
        ...state,
        isMuted: !state.isMuted,
      };

    case 'VIDEO_TOGGLE':
      return {
        ...state,
        isVideoEnabled: !state.isVideoEnabled,
      };

    case 'SCREEN_SHARE_TOGGLE':
      return {
        ...state,
        isScreenSharing: !state.isScreenSharing,
      };

    case 'UPDATE_STATUS':
      return {
        ...state,
        status: action.payload,
      };

    case 'ADD_PARTICIPANT':
      return {
        ...state,
        participants: [...state.participants, action.payload],
        status: 'ONGOING',
      };

    case 'REMOVE_PARTICIPANT':
      return {
        ...state,
        participants: state.participants.filter(p => p.userId !== action.payload),
      };

    default:
      return state;
  }
};

const CallContext = createContext<CallContextType | undefined>(undefined);

export const CallProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [callState, dispatch] = useReducer(callReducer, initialState);

  const joinCall = (callId: string, callType: 'audio' | 'video', participants: CallParticipant[]) => {
    dispatch({
      type: 'JOIN_CALL',
      payload: { callId, callType, participants }
    });
  };

  const leaveCall = () => {
    dispatch({ type: 'LEAVE_CALL' });
  };

  const toggleMute = () => {
    dispatch({ type: 'MUTE_TOGGLE' });
  };

  const toggleVideo = () => {
    dispatch({ type: 'VIDEO_TOGGLE' });
  };

  const toggleScreenShare = () => {
    dispatch({ type: 'SCREEN_SHARE_TOGGLE' });
  };

  const updateCallStatus = (status: 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED') => {
    dispatch({ type: 'UPDATE_STATUS', payload: status });
  };

  const addParticipant = (participant: CallParticipant) => {
    dispatch({ type: 'ADD_PARTICIPANT', payload: participant });
  };

  const removeParticipant = (userId: number) => {
    dispatch({ type: 'REMOVE_PARTICIPANT', payload: userId });
  };

  const value: CallContextType = {
    callState,
    dispatch,
    joinCall,
    leaveCall,
    toggleMute,
    toggleVideo,
    toggleScreenShare,
    updateCallStatus,
    addParticipant,
    removeParticipant,
  };

  return (
    <CallContext.Provider value={value}>
      {children}
    </CallContext.Provider>
  );
};

export const useCall = (): CallContextType => {
  const context = useContext(CallContext);
  if (context === undefined) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
};
