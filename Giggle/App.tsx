import React, { useEffect } from 'react';
import { SafeAreaView, StyleSheet, StatusBar, Platform, View, useColorScheme } from 'react-native';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { Provider, useSelector } from 'react-redux';
import store from './src/redux/store';
import { GlobalProvider } from './src/context/GlobalContext';
import AppNavigator from './src/navigation/Appnavigator';
import { setupFCMListeners } from './src/utils/fcm';
import { requestAllPermissions } from './src/utils/permissions';
import { useTheme } from './src/utils/themeHelper';
import { updateUserOnlineStatus } from './src/api/userDataUpdate';
import { createDefaultChannel, registerForegroundNotificationHandler } from './src/utils/fcmNotification';
import { getInitialNotificationTap, onNotificationOpenedAppTap } from './src/utils/fcmNotification';
// import { Socket } from 'socket.io-client';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#6200EE',
  },
};

function AppWithOnlineStatus() {
  const currentTheme = useTheme();
  const colorScheme = useColorScheme();
  const isAuthenticated = useSelector((state: any) => state.auth.isAuthenticated);

  useEffect(() => {
    createDefaultChannel();
    registerForegroundNotificationHandler();
    setupFCMListeners();
    requestAllPermissions();
    if (typeof global !== 'undefined') {
      (global as any).__REDUX_STORE__ = store;
    }
    // Only set user as online if authenticated
    if (isAuthenticated) {
      updateUserOnlineStatus(true).catch(() => {});
    }

    // Handle notification tap (cold start)
    getInitialNotificationTap().then(payload => {
      if (payload) {
        console.log('App opened from notification (cold start):', payload);
        // TODO: Navigate or handle as needed
      }
    });

    // Handle notification tap (background)
    const unsub = onNotificationOpenedAppTap(payload => {
      console.log('App opened from notification (background):', payload);
      // TODO: Navigate or handle as needed
    });
    return () => {
      if (unsub) unsub();
    };
  }, [isAuthenticated]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.background }]}>
      <StatusBar
        barStyle={colorScheme === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={currentTheme.surface}
        animated={true}
        hidden={false}
        showHideTransition="fade"
        networkActivityIndicatorVisible={true}
        translucent={Platform.OS === 'android'}
      />
      <PaperProvider theme={theme}>
        <GlobalProvider>
          <AppNavigator />
        </GlobalProvider>
      </PaperProvider>
    </SafeAreaView>
  );
}

function App(): React.JSX.Element {
  return (
    <Provider store={store}>
      <AppWithOnlineStatus />
    </Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
});

export default App;




// // In your main app component
// useEffect(() => {
//   const handleAppStateChange = (nextAppState) => {
//     if (nextAppState === 'background' || nextAppState === 'inactive') {
//       socket?.disconnect();
//     } else if (nextAppState === 'active') {
//       Socket?.connect();
//     }
//   };

//   AppState.addEventListener('change', handleAppStateChange);
//   return () => AppState.removeEventListener('change', handleAppStateChange);
// }, []);