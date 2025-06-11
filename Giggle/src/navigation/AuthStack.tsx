import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';


export type AuthStackParamList = {
  Login: undefined;
  ForgotPassword: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

const AuthStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{headerShown: false, animation: 'slide_from_right'}}
      initialRouteName="Login">
      <Stack.Screen name="Login" component={require('../screens/Login').default} />

    </Stack.Navigator>
  );
};

export default AuthStack;