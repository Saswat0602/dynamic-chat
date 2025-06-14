import { getApp } from '@react-native-firebase/app';
import { getMessaging, getToken, onMessage } from '@react-native-firebase/messaging';
import { Platform } from 'react-native';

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
  });

  // Handle background messages
  messaging.setBackgroundMessageHandler(async remoteMessage => {
    console.log('Received background message:', remoteMessage);
  });
};