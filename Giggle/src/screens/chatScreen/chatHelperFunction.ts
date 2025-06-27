export interface Message {
  id: number;
  content: string;
  senderId: number;
  conversationId: number;
  createdAt: string;
  type: string;
  sender?: any;
  deliveryStatus?: {
    isDelivered: boolean;
    deliveredTo: number[];
    isRead: boolean;
    readBy: number[];
    myStatus?: any;
  };
}
export interface MessageWithDate extends Message {
  showDateHeader?: boolean;
  dateHeaderText?: string;
}


export const formatLastSeen = (lastSeen: string) => {
    if (!lastSeen) return '';

    const date = new Date(lastSeen);
    const now = new Date();

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const messageTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    if (messageDate.getTime() === today.getTime()) {
        // Today: show only time
        return `last seen today at ${messageTime}`;
    } else if (messageDate.getTime() === yesterday.getTime()) {
        // Yesterday: show 'Yesterday' and time
        return `last seen yesterday at ${messageTime}`;
    } else if (now.getTime() - messageDate.getTime() < 7 * 24 * 60 * 60 * 1000) {
        // Within this week: show day of week and time
        return `last seen ${daysOfWeek[date.getDay()]} at ${messageTime}`;
    } else {
        // Else: show date and time (e.g., 26 June 2026 at 14:30)
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return `last seen ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()} at ${messageTime}`;
    }
};

export const getUserInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const getDateKey = (date: Date): string => {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};


export const processMessagesWithDates = (messages: Message[]): MessageWithDate[] => {
    if (messages.length === 0) return [];

    // Process in chronological order
    const chronological = [...messages].reverse();
    const processedMessages: MessageWithDate[] = [];
    let lastDateKey = '';

    for (let i = 0; i < chronological.length; i++) {
        const currentMessage = chronological[i];
        const currentDate = new Date(currentMessage.createdAt);
        const currentDateKey = getDateKey(currentDate);

        let showDateHeader = false;
        let dateHeaderText = '';

        if (i === 0 || currentDateKey !== lastDateKey) {
            showDateHeader = true;
            dateHeaderText = formatDateForHeader(currentDate);
            lastDateKey = currentDateKey;
        }

        processedMessages.push({
            ...currentMessage,
            showDateHeader,
            dateHeaderText
        });
    }

    // Reverse back for inverted list (newest first)
    return processedMessages.reverse();
};


export const formatDateForHeader = (date: Date): string => {
    const now = new Date();
    const messageDate = new Date(date);

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const messageDateStart = new Date(messageDate.getFullYear(), messageDate.getMonth(), messageDate.getDate());

    const todayTime = today.getTime();
    const yesterdayTime = yesterday.getTime();
    const messageDateTime = messageDateStart.getTime();

    if (messageDateTime === todayTime) {
        return 'Today';
    } else if (messageDateTime === yesterdayTime) {
        return 'Yesterday';
    } else {
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return `${messageDate.getDate()} ${months[messageDate.getMonth()]} ${messageDate.getFullYear()}`;
    }
};