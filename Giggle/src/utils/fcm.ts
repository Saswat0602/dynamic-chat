import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';

export const getFCMToken = async () => {
  try {
    const fcmToken = await messaging().getToken();
    return fcmToken;
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return null;
  }
};

export const setupFCMListeners = () => {
  // Handle foreground messages
  messaging().onMessage(async remoteMessage => {
    console.log('Received foreground message:', remoteMessage);
  });

  // Handle background messages
  messaging().setBackgroundMessageHandler(async remoteMessage => {
    console.log('Received background message:', remoteMessage);
  });
};