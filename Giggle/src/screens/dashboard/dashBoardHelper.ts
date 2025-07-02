export function getNormalizedLastMessageObj(chat: any, statusObj?: any) {
  // Prefer the lastMessage from statusObj if available
  const lastMsg = statusObj?.lastMessage || chat.lastMessageObj || chat.lastMessage;
  console.log(lastMsg,"getNormalizedLastMessageObj")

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
      deliveryStatus: (() => {
        // If deliveryStatus is already an object with isDelivered/isRead, use it directly
        if (
          lastMsg.deliveryStatus &&
          typeof lastMsg.deliveryStatus === 'object' &&
          ('isDelivered' in lastMsg.deliveryStatus || 'isRead' in lastMsg.deliveryStatus)
        ) {
          return lastMsg.deliveryStatus;
        }
        // Otherwise, try to build from readStatus or deliveryStatus array
        const status = Array.isArray(lastMsg.readStatus)
          ? lastMsg.readStatus
          : (Array.isArray(lastMsg.deliveryStatus) ? lastMsg.deliveryStatus : []);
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

