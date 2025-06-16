import React, { useEffect } from 'react';
import { SafeAreaView, StyleSheet, StatusBar, Platform, View } from 'react-native';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { Provider } from 'react-redux';
import store from './src/redux/store';
import { GlobalProvider } from './src/context/GlobalContext';
import AppNavigator from './src/navigation/Appnavigator';
import { setupFCMListeners } from './src/utils/fcm';
import { requestAllPermissions } from './src/utils/permissions';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#6200EE',
  },
};

function App(): React.JSX.Element {
  useEffect(() => {
    setupFCMListeners();
    requestAllPermissions();

  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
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