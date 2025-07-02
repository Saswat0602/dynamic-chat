import { PermissionsAndroid, Platform } from 'react-native';

export const requestAllPermissions = async () => {
  if (Platform.OS !== 'android') return;

  const isAndroid13Plus = Platform.Version >= 33;

  const basePermissions = [
    PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
    PermissionsAndroid.PERMISSIONS.WRITE_CONTACTS,
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
  ];

  const mediaPermissions = isAndroid13Plus
    ? [
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      ]
    : [
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        ...(Platform.Version <= 28
          ? [PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE]
          : []),
      ];

  const allPermissions = [...basePermissions, ...mediaPermissions];

  try {
    // Request regular permissions
    const granted = await PermissionsAndroid.requestMultiple(allPermissions);

    Object.entries(granted).forEach(([key, value]) => {
      if (value === PermissionsAndroid.RESULTS.GRANTED) {
        // console.log(`${key} granted`);
      } else {
        console.warn(`${key} denied`);
      }
    });

    // Always attempt notification permission
    if (isAndroid13Plus) {
      const notifStatus = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (notifStatus === PermissionsAndroid.RESULTS.GRANTED) {
        console.log('POST_NOTIFICATIONS granted');
      } else {
        console.warn('POST_NOTIFICATIONS denied');
      }
    } else {
      console.log('POST_NOTIFICATIONS automatically granted on Android < 13');
    }
  } catch (err) {
    console.warn('Permission error:', err);
  }
};
