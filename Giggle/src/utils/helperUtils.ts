export const formatTime = (isoString: string) => {
  if (!isoString) return '';
  
  const messageDate = new Date(isoString);
  const now = new Date();

  // Check if the date is valid
  if (isNaN(messageDate.getTime())) return '';

  const isSameDay =
    messageDate.getFullYear() === now.getFullYear() &&
    messageDate.getMonth() === now.getMonth() &&
    messageDate.getDate() === now.getDate();

  if (isSameDay) {
    // Format as hh:mm AM/PM
    let hours = messageDate.getHours();
    const minutes = messageDate.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;
    hours = hours || 12; // Convert 0 to 12
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;

    return `${hours}:${formattedMinutes} ${ampm}`;
  } else {
    // Check if it's yesterday
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = 
      messageDate.getFullYear() === yesterday.getFullYear() &&
      messageDate.getMonth() === yesterday.getMonth() &&
      messageDate.getDate() === yesterday.getDate();

    if (isYesterday) {
      return 'Yesterday';
    } else {
      // Format as 28 June
      const day = messageDate.getDate();
      const monthName = messageDate.toLocaleString('default', { month: 'long' });
      return `${day} ${monthName}`;
    }
  }
};
