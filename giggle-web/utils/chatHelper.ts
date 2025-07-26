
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

export function formatTime(isoString: string) {
  if (!isoString) return '';
  const messageDate = new Date(isoString);
  const now = new Date();
  if (isNaN(messageDate.getTime())) return '';
  const isSameDay =
    messageDate.getFullYear() === now.getFullYear() &&
    messageDate.getMonth() === now.getMonth() &&
    messageDate.getDate() === now.getDate();
  if (isSameDay) {
    let hours = messageDate.getHours();
    const minutes = messageDate.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours || 12;
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
    return `${hours}:${formattedMinutes} ${ampm}`;
  } else {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      messageDate.getFullYear() === yesterday.getFullYear() &&
      messageDate.getMonth() === yesterday.getMonth() &&
      messageDate.getDate() === yesterday.getDate();
    if (isYesterday) {
      return 'Yesterday';
    } else {
      const day = messageDate.getDate();
      const monthName = messageDate.toLocaleString('default', { month: 'long' });
      return `${day} ${monthName}`;
    }
  }
}

export function formatLastSeen(lastSeen: string) {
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
}

export function getUserInitials(name: string) {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

