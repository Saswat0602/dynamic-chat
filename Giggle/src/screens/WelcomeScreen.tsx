import { View, Text } from 'react-native'
import React from 'react'

const WelcomeScreen = () => {
  return (
    <View style ={{ flex: 1, justifyContent: 'center', alignItems: 'center' ,backgroundColor:"red"}}>
      <Text style={{ fontSize: 24, fontWeight: 'bold' }}>Welcome to Giggle!</Text>
      <Text style={{ fontSize: 16, marginTop: 10 }}>Your journey begins here.</Text>
      <Text style={{ fontSize: 16, marginTop: 5 }}>Enjoy exploring the app!</Text>
      <Text style={{ fontSize: 16, marginTop: 5 }}>Stay tuned for more features.</Text>             
      <Text>WelcomeScreen</Text>
    </View>
  )
}

export default WelcomeScreen