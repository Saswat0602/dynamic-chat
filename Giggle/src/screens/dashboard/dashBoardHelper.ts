export function getNormalizedLastMessageObj(chat: any) {
  if (chat.lastMessageObj && typeof chat.lastMessageObj === 'object') {
    return chat.lastMessageObj;
  }
  const lastMsg = chat.lastMessage;
  if (typeof lastMsg === 'object' && lastMsg && 'id' in lastMsg) {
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
      deliveryStatus: (() => {
        const status = Array.isArray(lastMsg.readStatus) ? lastMsg.readStatus : [];
        const deliveredTo = status.filter((s: any) => s.isRead === false).map((s: any) => s.userId);
        const readBy = status.filter((s: any) => s.isRead === true).map((s: any) => s.userId);
        return {
          isDelivered: deliveredTo.length > 0,
          deliveredTo,
          isRead: readBy.length > 0,
          readBy,
        };
      })(),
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

