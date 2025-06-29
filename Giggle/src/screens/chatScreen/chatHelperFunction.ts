import { Message, MessageWithDate } from "../../types/chatScreenTypes";

export const createThrottle = <T extends (...args: any[]) => any>(
    func: T,
    limit: number
): T & { cancel: () => void } => {
    let inThrottle = false;
    let lastResult: ReturnType<T>;
    let timeoutId: NodeJS.Timeout;

    const throttled = ((...args: Parameters<T>): ReturnType<T> => {
        if (!inThrottle) {
            lastResult = func(...args);
            inThrottle = true;
            timeoutId = setTimeout(() => {
                inThrottle = false;
            }, limit);
        }
        return lastResult;
    }) as T & { cancel: () => void };

    throttled.cancel = () => {
        if (timeoutId) clearTimeout(timeoutId);
        inThrottle = false;
    };

    return throttled;
};



export const formatLastSeen = (lastSeen: string) => {
    if (!lastSeen) return '';

    const date = new Date(lastSeen);
    const now = new Date();

    const stripTime = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

    const today = stripTime(now);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const messageDate = stripTime(date);

    // AM/PM time
    const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];

    const prefix = 'last seen';

    if (messageDate.getTime() === today.getTime()) {
        return `${prefix} today at ${time}`;
    }

    if (messageDate.getTime() === yesterday.getTime()) {
        return `${prefix} yesterday at ${time}`;
    }

    const diffMs = today.getTime() - messageDate.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    if (diffDays < 7) {
        return `${prefix} ${daysOfWeek[date.getDay()]} at ${time}`;
    }

    return `${prefix} ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()} at ${time}`;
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