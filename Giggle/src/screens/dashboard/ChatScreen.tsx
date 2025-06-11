import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import CustomHeader from '../../components/common/CustomHeader';

const ChatScreen = () => {
  return (
    <>
      <CustomHeader screenName="Chats" />
      <View style={styles.container}>
        <Text style={styles.text}>Chat Screen</Text>
      </View>
    </>

  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  text: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
  },
});

export default ChatScreen; 