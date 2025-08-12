'use client';

import React, { useEffect } from 'react';
import { CallLogs } from '../../components/call/CallLogs';
import { useCallManager } from '../../hooks/useCallManager';
import { useAuth } from '../../hooks/useAuth';
import { Phone, Video, Clock, Users } from 'lucide-react';

export default function CallsPage() {
  const { callStats, fetchCallStats, isLoading } = useCallManager();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchCallStats(user.id);
    }
  }, [user, fetchCallStats]);

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Call History</h1>
          <p className="text-gray-400">View and manage your call logs</p>
        </div>

        {/* Call Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Calls</p>
                <p className="text-2xl font-bold text-white">{callStats.totalCalls}</p>
              </div>
              <Phone className="w-8 h-8 text-blue-400" />
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Duration</p>
                <p className="text-2xl font-bold text-white">
                  {formatDuration(callStats.totalDuration)}
                </p>
              </div>
              <Clock className="w-8 h-8 text-green-400" />
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Missed Calls</p>
                <p className="text-2xl font-bold text-white">{callStats.missedCalls}</p>
              </div>
              <Video className="w-8 h-8 text-red-400" />
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Avg Duration</p>
                <p className="text-2xl font-bold text-white">
                  {formatDuration(callStats.averageDuration)}
                </p>
              </div>
              <Users className="w-8 h-8 text-purple-400" />
            </div>
          </div>
        </div>

        {/* Call Logs */}
        <div className="bg-gray-800 rounded-lg border border-gray-700">
          <CallLogs className="p-6" />
        </div>
      </div>
    </div>
  );
}
