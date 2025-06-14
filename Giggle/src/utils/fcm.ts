import messaging from '@react-native-firebase/messaging';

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
  messaging().onMessage(async remoteMessage => {
    console.log('Received foreground message:', remoteMessage);
  });

  messaging().setBackgroundMessageHandler(async remoteMessage => {
    console.log('Received background message:', remoteMessage);
  });
};