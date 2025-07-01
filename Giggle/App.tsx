import React, { useEffect } from 'react';
import { SafeAreaView, StyleSheet, StatusBar, Platform, View, useColorScheme } from 'react-native';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { Provider } from 'react-redux';
import store from './src/redux/store';
import { GlobalProvider } from './src/context/GlobalContext';
import AppNavigator from './src/navigation/Appnavigator';
import { setupFCMListeners } from './src/utils/fcm';
import { requestAllPermissions } from './src/utils/permissions';
import { useTheme } from './src/utils/themeHelper';
import { updateUserOnlineStatus } from './src/api/userDataUpdate';
// import { Socket } from 'socket.io-client';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#6200EE',
  },
};

function App(): React.JSX.Element {
  const currentTheme = useTheme();
  const colorScheme = useColorScheme();

  useEffect(() => {
    setupFCMListeners();
    requestAllPermissions();
    
    // Ensure global store reference is set
    if (typeof global !== 'undefined') {
      (global as any).__REDUX_STORE__ = store;
    }
    // Set user as online when app opens
    updateUserOnlineStatus(true).catch(() => {});
  }, []);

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
        <Provider store={store}>
          <GlobalProvider>
            <AppNavigator />
          </GlobalProvider>
        </Provider>
      </PaperProvider>
    </SafeAreaView>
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