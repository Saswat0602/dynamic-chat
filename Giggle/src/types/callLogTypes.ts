export interface CallLogItem {
  id: string;
  name: string;
  time: string;
  date: string;
  avatar: string;
  callType: 'incoming' | 'outgoing' | 'missed';
  callDuration?: string;
  isVideo: boolean;
  isGroup: boolean;
}