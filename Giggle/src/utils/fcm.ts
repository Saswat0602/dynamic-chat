import { getApp } from '@react-native-firebase/app';
import { getMessaging, getToken, onMessage } from '@react-native-firebase/messaging';
import { displayLocalNotification } from './fcmNotification';

export const getFCMToken = async () => {
  try {
    const app = getApp();
    const messaging = getMessaging(app);
    const fcmToken = await getToken(messaging);
    return fcmToken;
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return null;
  }
};

export const setupFCMListeners = () => {
  const app = getApp();
  const messaging = getMessaging(app);

  // Handle foreground messages
  onMessage(messaging, async remoteMessage => {
    console.log('Received foreground message:', remoteMessage);
    // Show popup notification using Notifee
    if (remoteMessage?.notification) {
      await displayLocalNotification({
        title: remoteMessage.notification.title || 'New Message',
        body: remoteMessage.notification.body || '',
        data: remoteMessage.data,
      });
    }
  });

  // Handle background messages
  messaging.setBackgroundMessageHandler(async remoteMessage => {
    console.log('Received background message:', remoteMessage);
  });
};
