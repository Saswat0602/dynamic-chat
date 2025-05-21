import React from 'react';
import { SafeAreaView, Text, useColorScheme, StyleSheet } from 'react-native';
import { Colors } from 'react-native/Libraries/NewAppScreen';

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDarkMode ? Colors.black : Colors.white }]}>
      <Text style={[styles.text, { color: isDarkMode ? Colors.white : Colors.black }]}>
        Hello, world!  
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,               
    justifyContent: 'center', 
    alignItems: 'center',    
  },
  text: {
    fontSize: 24,
    fontWeight: '600',
  },
});

export default App;
