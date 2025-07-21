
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
    return {
      id: lastMsg.id,
      content: lastMsg.content,
      createdAt: lastMsg.createdAt,
      sender: lastMsg.sender && typeof lastMsg.sender === 'object'
        ? {
            id: lastMsg.sender.id,
            name: lastMsg.sender.name,
            profilePicture: lastMsg.sender.profilePicture,
          }
        : undefined,
      deliveryStatus: lastMsg.deliveryStatus,
      clientMessageId: lastMsg.clientMessageId,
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

