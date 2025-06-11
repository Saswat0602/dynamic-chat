import React from 'react';
import { SafeAreaView, StyleSheet, StatusBar, Platform, View } from 'react-native';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { Provider } from 'react-redux';
import store from './src/redux/store';
import { GlobalProvider } from './src/context/GlobalContext';
import AppNavigator from './src/navigation/Appnavigator';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#6200EE', 
  },
};

function App(): React.JSX.Element {
  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        translucent={Platform.OS === 'android'}
      />
      <PaperProvider theme={theme}>
        <Provider store={store}>
          <GlobalProvider>
            <AppNavigator/>
          </GlobalProvider>
        </Provider>
      </PaperProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;