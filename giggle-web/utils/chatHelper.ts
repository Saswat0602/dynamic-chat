import { Message, MessageWithDate } from '@/types/chatScreenTypes';

export const PERFORMANCE_CONFIG = {
  THROTTLE_SCROLL_MS: 16, // 60fps
  FLOATING_DATE_HIDE_DELAY: 2000,
  MESSAGE_LOAD_THRESHOLD: 0.1,
  ESTIMATED_MESSAGE_HEIGHT: 85,
  STATUS_PROCESS_INTERVAL: 500, // Reduced frequency
  SCROLL_DEBOUNCE_MS: 100,
  MAX_VISIBLE_MESSAGES: 100, // Virtual scrolling optimization
} as const;

export const VISIBLE_CONTENT_CONFIG = {
  minIndexForVisible: 0,
  autoscrollToTopThreshold: 10,
} as const;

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

export const createOptimizedScrollHandler = (
  processedMessages: MessageWithDate[],
  currentVisibleDate: string,
  onDateChange: (dateText: string) => void,
  onShowFloatingDate: (show: boolean) => void
) => {
  let lastProcessedIndex = -1;
  let hideTimeout: NodeJS.Timeout | null = null;

  return createThrottle((event: Event) => {
    const target = event.target as HTMLElement;
    const scrollTop = target.scrollTop;
    const scrollHeight = target.scrollHeight;
    const clientHeight = target.clientHeight;

    // Only process if we have messages and significant scroll
    if (scrollTop < 50 || processedMessages.length === 0) {
      onShowFloatingDate(false);
      return;
    }

    // Calculate visible index more efficiently
    const scrollRatio = Math.min(scrollTop / Math.max(scrollHeight - clientHeight, 1), 1);
    const visibleIndex = Math.floor(scrollRatio * processedMessages.length);
    const safeIndex = Math.min(Math.max(visibleIndex, 0), processedMessages.length - 1);

    // Skip if same index to reduce processing
    if (safeIndex === lastProcessedIndex) return;
    lastProcessedIndex = safeIndex;

    const visibleMessage = processedMessages[safeIndex];
    if (visibleMessage?.createdAt) {
      const messageDate = new Date(visibleMessage.createdAt);
      const dateText = formatDateForHeader(messageDate);

      if (dateText !== currentVisibleDate) {
        onDateChange(dateText);
        onShowFloatingDate(true);

        // Clear previous timeout
        if (hideTimeout) clearTimeout(hideTimeout);
        
        // Set new timeout
        hideTimeout = setTimeout(() => onShowFloatingDate(false), PERFORMANCE_CONFIG.FLOATING_DATE_HIDE_DELAY);
      }
    }
  }, PERFORMANCE_CONFIG.THROTTLE_SCROLL_MS);
};

export const formatLastSeen = (lastSeen: string) => {
    if (!lastSeen) return '';

    const date = new Date(lastSeen);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const stripTime = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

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

    console.log('📅 [processMessagesWithDates] Processing', messages.length, 'messages');

    // Sort messages chronologically (oldest to newest)
    const chronological = [...messages].sort((a, b) => 
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    
    const processedMessages: MessageWithDate[] = [];
    let lastDateKey = '';

    for (let i = 0; i < chronological.length; i++) {
        const currentMessage = chronological[i];
        const currentDate = new Date(currentMessage.createdAt);
        const currentDateKey = getDateKey(currentDate);

        let showDateHeader = false;
        let dateHeaderText = '';

        console.log('📅 [processMessagesWithDates] Processing message:', {
            index: i,
            content: currentMessage.content?.substring(0, 20) + '...',
            createdAt: currentMessage.createdAt,
            currentDateKey,
            lastDateKey,
            willShowHeader: i === 0 || currentDateKey !== lastDateKey
        });

        if (i === 0 || currentDateKey !== lastDateKey) {
            showDateHeader = true;
            dateHeaderText = formatDateForHeader(currentDate);
            lastDateKey = currentDateKey;
            
            console.log('📅 [processMessagesWithDates] New date header:', {
                dateHeaderText,
                currentDateKey,
                messageIndex: i,
                messageContent: currentMessage.content?.substring(0, 20) + '...'
            });
        }

        processedMessages.push({
            ...currentMessage,
            showDateHeader,
            dateHeaderText
        });
    }

    console.log('📅 [processMessagesWithDates] Processed', processedMessages.length, 'messages with', 
        processedMessages.filter(m => m.showDateHeader).length, 'date headers');

    // Return in chronological order (oldest to newest) - no need to reverse
    return processedMessages;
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

/**
 * Transforms a raw AI response into a more readable, point-wise, and visually appealing format for the chat UI.
 * - Converts markdown bold/italic to HTML tags.
 * - Converts numbered and bullet lists to HTML lists.
 * - Optionally, you can further enhance formatting as needed.
 */
export function formatAIResponse(raw: string): string {
  let formatted = raw;

  // Remove citation markers like [1], [2], [3], etc.
  formatted = formatted.replace(/\[\d+\]/g, '');

  // Convert markdown bold/italic to HTML
  formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  formatted = formatted.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // If the response is already a list, keep it as a list
  if (/^\s*[-*]\s|\d+\.\s/m.test(formatted)) {
    // Convert numbered lists
    formatted = formatted.replace(/(\d+)\.\s(.+?)(?=\n|$)/g, '<li>$2</li>');
    if (/<li>/.test(formatted)) {
      formatted = formatted.replace(/(<li>[\s\S]*?<\/li>)/g, '<ol>$1</ol>');
    }
    // Convert bullet points
    formatted = formatted.replace(/[-*]\s(.+?)(?=\n|$)/g, '<li>$1</li>');
    if (/<li>/.test(formatted)) {
      formatted = formatted.replace(/(<li>[\s\S]*?<\/li>)/g, '<ul>$1</ul>');
    }
    formatted = formatted.replace(/\n/g, '<br/>');
    return formatted;
  }

  // Otherwise, split into summary and facts
  // Find the first sentence (ends with . ! or ?) using a workaround for multi-line
  const summaryMatch = formatted.match(/^(.*?[.!?])\s+([\s\S]*)$/);
  if (summaryMatch) {
    const summary = summaryMatch[1].trim();
    let rest = summaryMatch[2].trim();
    // Split rest into facts (by newlines, semicolons, or periods followed by space and uppercase letter)
    let facts = rest.split(/\n|;|(?<=\.)\s+(?=[A-Z])/).map(f => f.trim()).filter(f => f.length > 2);
    // Remove trailing periods for bullet points
    facts = facts.map(f => f.replace(/\.$/, ''));
    formatted = `<div>${summary}</div>`;
    if (facts.length > 0) {
      formatted += '<ul>' + facts.map(f => `<li>${f}</li>`).join('') + '</ul>';
    }
    return formatted;
  }

  // If nothing else, just return with newlines as <br/>
  formatted = formatted.replace(/\n/g, '<br/>');
  return formatted;
}

export function getNormalizedLastMessageObj(chat: any, statusObj?: any) {
  // Prefer the lastMessage from statusObj if available
  const lastMsg = statusObj?.lastMessage || chat.lastMessageObj || chat.lastMessage;
  if (lastMsg && typeof lastMsg === 'object' && 'id' in lastMsg) {
    let sender: import('@/types/chatDashboardTypes').UserSummary | null | undefined = undefined;
    if (lastMsg.sender && typeof lastMsg.sender === 'object') {
      // Fill missing fields with defaults
      sender = {
        id: lastMsg.sender.id,
        name: lastMsg.sender.name || '',
        username: lastMsg.sender.username || '',
        phoneNumber: lastMsg.sender.phoneNumber || '',
        profilePicture: lastMsg.sender.profilePicture || '',
        isOnline: typeof lastMsg.sender.isOnline === 'boolean' ? lastMsg.sender.isOnline : false,
      };
    }
    return {
      id: lastMsg.id,
      content: lastMsg.content,
      createdAt: lastMsg.createdAt,
      sender,
      deliveryStatus: lastMsg.deliveryStatus || {
        isDelivered: false,
        deliveredTo: [],
        isRead: false,
        readBy: [],
      },
      clientMessageId: lastMsg.clientMessageId || null,
    };
  }
  if (typeof lastMsg === 'string' && lastMsg.length > 0) {
    return {
      id: null,
      content: lastMsg,
      createdAt: chat.time || null,
      sender: chat.otherUser || null,
      deliveryStatus: {
        isDelivered: false,
        deliveredTo: [],
        isRead: false,
        readBy: [],
      },
      clientMessageId: null,
    };
  }
  return null;
}

export const formatTime = (isoString: string) => {
  const date = new Date(isoString);
  
  // Only show time in AM/PM format
  const formattedTime = date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit', 
    hour12: true 
  });
  
  return formattedTime;
};

