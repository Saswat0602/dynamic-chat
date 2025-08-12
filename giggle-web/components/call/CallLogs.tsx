'use client';

import React, { useState, useEffect } from 'react';
import { useCallManager } from '../../hooks/useCallManager';
import { CallSession } from '../../types/callTypes';
import { 
  Phone, 
  Video,
  Clock,
  Trash2,
  Filter,
  Calendar
} from 'lucide-react';

interface CallLogsProps {
  className?: string;
}

export const CallLogs: React.FC<CallLogsProps> = ({ className = '' }) => {
  const { callLogs, fetchCallLogs, deleteCallLog, isLoading, error } = useCallManager();
  const [filter, setFilter] = useState<'all' | 'RINGING' | 'ONGOING' | 'ENDED' | 'MISSED'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchCallLogs({ status: filter === 'all' ? undefined : filter });
  }, [filter, fetchCallLogs]);

  const handleDeleteCall = async (callId: string) => {
    if (confirm('Are you sure you want to delete this call log?')) {
      await deleteCallLog(callId);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RINGING':
        return 'text-yellow-500';
      case 'ONGOING':
        return 'text-green-500';
      case 'ENDED':
        return 'text-gray-500';
      case 'MISSED':
        return 'text-red-500';
      default:
        return 'text-gray-400';
    }
  };

  const getCallTypeIcon = (callType: string) => {
    return callType === 'video' ? (
      <Video className="w-5 h-5" />
    ) : (
      <Phone className="w-5 h-5" />
    );
  };

  const formatDuration = (startedAt?: string, endedAt?: string) => {
    if (!startedAt || !endedAt) return 'N/A';
    
    const start = new Date(startedAt);
    const end = new Date(endedAt);
    const duration = Math.floor((end.getTime() - start.getTime()) / 1000);
    
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const filteredLogs = callLogs.filter(call => {
    const matchesSearch = 
      call.callId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      call.participants.some(p => 
        p.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    
    return matchesSearch;
  });

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">Call History</h2>
        <div className="flex items-center space-x-2">
          <Filter className="w-5 h-5 text-gray-400" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="bg-gray-700 text-white px-3 py-1 rounded-md text-sm"
          >
            <option value="all">All Calls</option>
            <option value="RINGING">Ringing</option>
            <option value="ONGOING">Ongoing</option>
            <option value="ENDED">Ended</option>
            <option value="MISSED">Missed</option>
          </select>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search calls..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-gray-700 text-white px-4 py-2 rounded-md pl-10"
        />
        <Clock className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-400 px-4 py-2 rounded-md">
          {error}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      )}

      {/* Call Logs */}
      {!isLoading && filteredLogs.length === 0 && (
        <div className="text-center py-8 text-gray-400">
          <Phone className="w-12 h-12 mx-auto mb-2" />
          <p>No call logs found</p>
        </div>
      )}

      {/* Call Logs List */}
      <div className="space-y-3">
        {filteredLogs.map((call) => (
          <div
            key={call.id}
            className="bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {/* Call Type Icon */}
                <div className="text-blue-400">
                  {getCallTypeIcon(call.callType)}
                </div>

                {/* Call Info */}
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h3 className="font-medium text-white">
                      {call.callType === 'video' ? 'Video Call' : 'Audio Call'}
                    </h3>
                    <span className={`text-sm ${getStatusColor(call.status)}`}>
                      {call.status}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-400 mt-1">
                    <div className="flex items-center space-x-4">
                      <span>ID: {call.callId}</span>
                      <span>Duration: {formatDuration(call.startedAt, call.endedAt)}</span>
                      <span>Participants: {call.participants.length}</span>
                    </div>
                  </div>

                  {/* Participants */}
                  <div className="text-sm text-gray-500 mt-2">
                    {call.participants.map(p => p.user?.name).filter(Boolean).join(', ')}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2">
                {/* Date */}
                <div className="text-sm text-gray-400 flex items-center space-x-1">
                  <Calendar className="w-4 h-4" />
                  <span>{new Date(call.createdAt).toLocaleDateString()}</span>
                </div>

                {/* Delete Button */}
                <button
                  onClick={() => handleDeleteCall(call.callId)}
                  className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-md transition-colors"
                  title="Delete call log"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
