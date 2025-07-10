import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';

// Create a notification channel (Android)
export async function createDefaultChannel() {
  await notifee.createChannel({
    id: 'default',
    name: 'Default Channel',
    importance: AndroidImportance.HIGH,
  });
}

interface LocalNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
}

// Show a local notification popup
export async function displayLocalNotification({ title, body, data }: LocalNotificationPayload) {
  await createDefaultChannel();
  await notifee.displayNotification({
    title,
    body,
    data,
    android: {
      channelId: 'default',
      smallIcon: 'ic_launcher',
      pressAction: { id: 'default' },
    },
    ios: {
      foregroundPresentationOptions: {
        alert: true,
        badge: true,
        sound: true,
        banner: true,
        list: true,
      },
    },
  });
}

// Register a handler for foreground notification events (optional, for custom popup logic)
export function registerForegroundNotificationHandler() {
  return notifee.onForegroundEvent(({ type }) => {
    if (type === EventType.DELIVERED) {
      // Custom logic if needed
    }
  });
}

// Handle notification tap when app is opened from a quit (cold start) state
export async function getInitialNotificationTap() {
  const initialMessage = await messaging().getInitialNotification();
  if (initialMessage) {
    return {
      type: 'fcm',
      data: initialMessage.data,
      notification: initialMessage.notification,
    };
  }
  return null;
}

// Handle notification tap when app is in background
export function onNotificationOpenedAppTap(listener: (payload: any) => void) {
  return messaging().onNotificationOpenedApp(remoteMessage => {
    listener({
      type: 'fcm',
      data: remoteMessage.data,
      notification: remoteMessage.notification,
    });
  });
} 