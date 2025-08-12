"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { useCallManager } from "../../hooks/useCallManager";
import { CallSession } from "../../types/callTypes";
import { Phone, Video, PhoneIncoming, PhoneOutgoing, PhoneMissed, Clock, Calendar } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

interface CallLogsProps {
  className?: string;
}

const formatDuration = (seconds: number) => {
  if (!seconds || seconds <= 0) return "00:00";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

const directionFor = (call: CallSession, me?: number) => {
  if (!me) return "outgoing" as const;
  if (call.status === "MISSED") {
    // If I created the call and it's missed, it's an unanswered outgoing
    return call.createdById === me ? "missed" : "missed";
  }
  return call.createdById === me ? "outgoing" : "incoming";
};

const otherUserFor = (call: CallSession, me?: number) => {
  const otherP = call.participants.find((p) => p.userId !== me);
  // @ts-ignore createdBy is included
  const createdBy = (call as any).createdBy;
  return otherP?.user || (createdBy && createdBy.id !== me ? createdBy : call.participants[0]?.user);
};

export const CallLogs: React.FC<CallLogsProps> = ({ className = "" }) => {
  const { callLogs, fetchCallLogs, isLoading, error } = useCallManager();
  const { user } = useAuth();
  const me = user?.id;

  const [tab, setTab] = useState<"all" | "incoming" | "outgoing" | "missed">("all");

  useEffect(() => {
    fetchCallLogs({});
  }, [fetchCallLogs]);

  const processed = useMemo(() => {
    const data = [...callLogs]
      .map((c) => {
        const rawDuration = (c as any).durationSec ?? (c.startedAt && c.endedAt ? Math.floor((new Date(c.endedAt).getTime() - new Date(c.startedAt).getTime()) / 1000) : 0);
        const direction = directionFor(c, me);
        const other = otherUserFor(c, me);
        const isVideo = c.callType === "video";
        // If call never connected (missed/ringing or only caller joined), force 0 duration
        const joinedCount = c.participants.filter((p) => !!p.joinedAt).length;
        const durationSec = (c.status === "MISSED" || c.status === "RINGING" || joinedCount <= 1) ? 0 : rawDuration;
        return {
          ...c,
          durationSec,
          direction,
          otherName: other?.name || `User ${other?.id ?? ""}`,
          otherAvatar: other?.profilePicture,
          isVideo,
          startedAtIso: (c.startedAt || c.createdAt) as any,
        } as any;
      })
      .sort((a, b) => new Date(b.startedAtIso).getTime() - new Date(a.startedAtIso).getTime());

    if (tab === "all") return data;
    return data.filter((c) => c.direction === tab);
  }, [callLogs, me, tab]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Tabs */}
      <div className="flex items-center gap-2">
        {(
          [
            { key: "all", label: "All" },
            { key: "incoming", label: "Incoming" },
            { key: "outgoing", label: "Outgoing" },
            { key: "missed", label: "Missed" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
              tab === (t.key as any) ? "bg-blue-600 text-white" : "bg-gray-700 text-gray-200 hover:bg-gray-600"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Loading and Error */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      )}
      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-400 px-4 py-2 rounded-md">{error}</div>
      )}

      {/* List */}
      <div className="">
        {processed.length === 0 && !isLoading ? (
          <div className="text-center py-8 text-gray-400">No call logs</div>
        ) : (
          processed.map((call: any) => {
            const dateStr = new Date(call.startedAtIso).toLocaleString();
            const dirIcon =
              call.direction === "missed" ? (
                <PhoneMissed className="w-4 h-4 text-red-500" />
              ) : call.direction === "incoming" ? (
                <PhoneIncoming className="w-4 h-4 text-green-500" />
              ) : (
                <PhoneOutgoing className="w-4 h-4 text-blue-500" />
              );

            return (
              <div key={call.id} className="flex items-center gap-4 p-4 bg-gray-800/40 border border-gray-700 rounded-xl mb-3 hover:bg-gray-800">
                {/* Avatar */}
                <div className="shrink-0">
                  {call.otherAvatar ? (
                    <Image src={call.otherAvatar} alt={call.otherName} width={44} height={44} className="rounded-full object-cover w-11 h-11" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gray-600 flex items-center justify-center text-white text-sm">
                      {call.otherName?.slice(0, 2)?.toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Main */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {dirIcon}
                    <span className="font-medium text-white truncate">{call.otherName}</span>
                  </div>
                  <div className="mt-1 text-xs sm:text-sm text-gray-400 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" /> {formatDuration(call.durationSec)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" /> {dateStr}
                    </span>
                  </div>
                </div>

                {/* Right: Call type */}
                <div className="shrink-0">
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full ${call.isVideo ? "bg-purple-600/20 text-purple-300" : "bg-blue-600/20 text-blue-300"}`}>
                    {call.isVideo ? <Video className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                    {call.isVideo ? "Video" : "Audio"}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
