export function normalizeDeliveryStatus(readStatus: any[]): {
  isDelivered: boolean,
  deliveredTo: number[],
  isRead: boolean,
  readBy: number[]
} {
  const deliveredTo = readStatus.filter((s: any) => s.isRead === false).map((s: any) => s.userId);
  const readBy = readStatus.filter((s: any) => s.isRead === true).map((s: any) => s.userId);
  return {
    isDelivered: deliveredTo.length > 0,
    deliveredTo,
    isRead: readBy.length > 0,
    readBy,
  };
} 