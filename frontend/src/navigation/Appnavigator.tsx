import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';



export type RootStackParamList = {
    Home: undefined;
    Chat: { userId: string };
};

const Stack = createStackNavigator<RootStackParamList>();

const AppNavigator = () => (
    <NavigationContainer>
        <Stack.Navigator initialRouteName="Home">
            <Stack.Screen
                name="Home"
                component={require('../screens/Home').default}
                options={{ headerShown: false }}
            />
  \

        </Stack.Navigator>
    </NavigationContainer>
);

export default AppNavigator;