import { useMemo } from "react";
import { UserDetails } from "../types/chatScreenTypes";

const useChatUserStatus = (userDetails: UserDetails, chatStatuses: any) => {
  return useMemo(() => {
    const otherUserId = String(userDetails.id);
    const status = chatStatuses?.[otherUserId];
    
    return status ? {
      isOnline: status.isOnline,
      lastSeen: status.lastSeen,
    } : {
      isOnline: userDetails.isOnline,
      lastSeen: userDetails.lastSeen,
    };
  }, [userDetails.id, userDetails.isOnline, userDetails.lastSeen, chatStatuses]);
};
export default useChatUserStatus;