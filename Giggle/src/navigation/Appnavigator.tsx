import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BottomTabNavigator from './BottomNavigator';
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text } from 'react-native';
import VerifyOTPScreen from '../screens/auth/VerifyOTPScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import AuthScreen from '../screens/auth/AuthScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

export type RootStackParamList = {
  Auth: undefined;
  VerifyOTP: { email: string };
  dashboard: undefined;
  welcome: undefined;
  Main: undefined;
  ForgotPassword: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  const [authenticated, setAuthenticated] = useState(true)
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch()
  useEffect(() => {

    const checkAuth = async () => {
      const token = await AsyncStorage.getItem('token');
      const userJson = await AsyncStorage.getItem('user');
      if (token && userJson) {
        setAuthenticated(true);
        const user = JSON.parse(userJson);
        // dispatch(login({ user, accessToken: token }));
      }
      setLoading(false);
    };

    checkAuth();

  }, []);
  if (loading) {
    return <Text>Loading...</Text>;
  }


  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName={authenticated ? "dashboard" : 'welcome'}>
        <Stack.Screen name="Auth" options={{ headerShown: false }} component={AuthScreen} />
        <Stack.Screen name="dashboard" options={{
          headerShown: false,
          gestureEnabled: false,
        }} component={BottomTabNavigator} />
        <Stack.Screen name="welcome" options={{ headerShown: false }} component={WelcomeScreen} />
        <Stack.Screen name="VerifyOTP" options={{ headerShown: false }} component={VerifyOTPScreen} />
        <Stack.Screen name="ForgotPassword" options={{ headerShown: false }} component={ForgotPasswordScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;