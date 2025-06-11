import React from 'react';
import { SafeAreaView, StyleSheet, StatusBar, Platform } from 'react-native';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import PhoneSignupScreen from './src/screens/auth/PhoneSignupScreen';
import { Provider } from 'react-redux';
import store from './src/redux/store';
import { GlobalProvider } from './src/context/GlobalContext';
import AuthScreen from './src/screens/auth/AuthScreen';
import VerifyOTPScreen from './src/screens/auth/VerifyOTPScreen';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#6200EE', 
  },
};

function App(): React.JSX.Element {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />
      <PaperProvider theme={theme}>
        <Provider store={store}>
          <GlobalProvider>
            {/* <VerifyOTPScreen /> */}
            <AuthScreen/>
          </GlobalProvider>
        </Provider>
      </PaperProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
});

export default App;