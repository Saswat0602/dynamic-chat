interface Message {
  id: number;
  content: string;
  senderId: number;
  conversationId: number;
  createdAt: string;
  type: string;
  sender?: any;
}
interface MessageWithDate extends Message {
  showDateHeader?: boolean;
  dateHeaderText?: string;
}


export const formatLastSeen = (lastSeen: string) => {
    if (!lastSeen) return 'last seen recently';

    const date = new Date(lastSeen);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'last seen recently';
    if (diffInHours < 24) return `last seen ${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `last seen ${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;

    return `last seen ${date.toLocaleDateString()}`;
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