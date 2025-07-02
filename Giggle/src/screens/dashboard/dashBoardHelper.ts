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

