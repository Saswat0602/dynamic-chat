import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BottomTabNavigator from './BottomNavigator';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Text, View, ActivityIndicator } from 'react-native';
import { initializeAuth } from '../redux/slices/authSlice';
import { AppDispatch, RootState } from '../redux/store';
import { SocketProvider } from '../context/SocketContext';

import VerifyOTPScreen from '../screens/auth/VerifyOTPScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import AuthScreen from '../screens/auth/AuthScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ChatScreen from '../screens/chatScreen/ChatScreen';
import ContactsScreen from '../screens/contactScreen/ContactScreen';

export type RootStackParamList = {
  Auth: undefined;
  VerifyOTP: { email: string };
  Dashboard: undefined;
  Welcome: undefined;
  Main: undefined;
  ForgotPassword: undefined;
  chatScreen: { user: any };
  contactScrreen: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch<AppDispatch>();
  
  // Get auth state from Redux with proper type checking
  const auth = useSelector((state: RootState) => state.auth);
  console.log(auth);
  const isAuthenticated = auth?.isAuthenticated ?? false;
  const user = auth?.user ?? null;
  const accessToken = auth?.accessToken ?? null;

  console.log('Auth State:', { isAuthenticated, user, accessToken });

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Initialize auth state from AsyncStorage
        await dispatch(initializeAuth());
        setLoading(false);
      } catch (error) {
        console.error('Error initializing auth:', error);
        setLoading(false);
      }
    };

    checkAuth();
  }, [dispatch]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0000ff" />
      </View>
    );
  }

  return (
    <SocketProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName={isAuthenticated ? 'Dashboard' : 'Auth'}
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Auth" component={AuthScreen} />
          <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen
            name="Dashboard"
            component={BottomTabNavigator}
            options={{
              gestureEnabled: false,
            }}
          />
          <Stack.Screen name="chatScreen" component={ChatScreen} />
          <Stack.Screen name="contactScrreen" component={ContactsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SocketProvider>
  );
};

export default AppNavigator;
