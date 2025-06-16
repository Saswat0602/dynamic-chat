import { PermissionsAndroid, Platform } from 'react-native';

export const requestAllPermissions = async () => {
  if (Platform.OS !== 'android') return;

  const permissions = [
    // PermissionsAndroid.PERMISSIONS.CAMERA,
    // PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
    PermissionsAndroid.PERMISSIONS.WRITE_CONTACTS,
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
    PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
    PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
  ];

  try {
    const granted = await PermissionsAndroid.requestMultiple(permissions);

    Object.entries(granted).forEach(([key, value]) => {
      if (value === PermissionsAndroid.RESULTS.GRANTED) {
        console.log(`${key} granted`);
      } else {
        console.warn(`${key} denied`);
      }
    });
  } catch (err) {
    console.warn('Permission error:', err);
  }
};
