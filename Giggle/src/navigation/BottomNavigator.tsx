import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, Animated, StyleSheet, Platform } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import LinearGradient from 'react-native-linear-gradient';
import { BlurView } from '@react-native-community/blur';
import ChatDashboardScreen from '../screens/dashboard/ChatDashboardScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import CallLogScreen from '../screens/callLog/CallLogScreen';
import { useTheme } from '../utils/themeHelper';

const Tab = createBottomTabNavigator();

const AnimatedTabIcon = ({ focused, iconName, label, size = 20 }: any) => {
  const theme = useTheme();
  const scaleValue = React.useRef(new Animated.Value(focused ? 1 : 0.8)).current;
  const opacityValue = React.useRef(new Animated.Value(focused ? 1 : 0.6)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: focused ? 1 : 0.8,
        useNativeDriver: true,
        tension: 150,
        friction: 7,
      }),
      Animated.timing(opacityValue, {
        toValue: focused ? 1 : 0.6,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        height: 50,
      }}
    >
      {focused ? (
        <Animated.View
          style={{
            transform: [{ scale: scaleValue }],
            opacity: opacityValue,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 20,
            width: 120,
            height: 40,
            paddingHorizontal: 12,
            paddingVertical: 8,
            shadowColor: theme.shadow,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
            overflow: 'hidden',
            backgroundColor: 'rgba(255,255,255,0.15)', // fallback for glass
          }}
        >
          {/* BlurView for glass effect */}
          {Platform.OS !== 'android' ? (
            <BlurView
              style={StyleSheet.absoluteFill}
              blurType="light"
              blurAmount={16}
              reducedTransparencyFallbackColor="white"
            />
          ) : null}
          {/* Gradient overlay */}
          <LinearGradient
            colors={theme.primaryGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              ...StyleSheet.absoluteFillObject,
              borderRadius: 20,
              opacity: 0.7,
            }}
          />
          {/* White overlay for extra glass */}
          <View
            style={{
              ...StyleSheet.absoluteFillObject,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.18)',
            }}
          />
          <FontAwesome
            name={iconName}
            size={size}
            color={theme.onPrimary}
            style={{ marginRight: 6 }}
          />
          <Text
            style={{
              color: theme.onPrimary,
              fontSize: 14,
              fontWeight: '600',
            }}
          >
            {label}
          </Text>
        </Animated.View>
      ) : (
        <Animated.View
          style={{
            transform: [{ scale: scaleValue }],
            opacity: opacityValue,
            alignItems: 'center',
            justifyContent: 'center',
            height: 40,
            width: 40,
            borderRadius: 20,
            backgroundColor: theme.surfaceVariant,
          }}
        >
          <FontAwesome 
            name={iconName} 
            size={size} 
            color={theme.onSurfaceVariant} 
          />
        </Animated.View>
      )}
    </View>
  );
};

const BottomTabNavigator = () => {
  const theme = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        let iconName = '';
        let label = '';

        switch (route.name) {
          case 'Chats':
            iconName = 'comment';
            label = 'Chat';
            break;
          case 'Calls':
            iconName = 'phone';
            label = 'Calls';
            break;
          case 'Profile':
            iconName = 'user';
            label = 'Profile';
            break;
        }

        return {
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon
              focused={focused}
              iconName={iconName}
              label={label}
              size={20}
            />
          ),
          tabBarStyle: {
            backgroundColor: theme.tabBarBackground,
            height: 70,
            borderTopColor: theme.outline,
            shadowColor: theme.shadow,
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 10,
            paddingBottom: 10,
            paddingTop: 10,
            position: 'relative',
            zIndex: 10,
          },
          headerShown: false,
          tabBarShowLabel: false,
          tabBarHideOnKeyboard: true,
          animationEnabled: true,
        };
      }}
    >
      <Tab.Screen name="Chats" component={ChatDashboardScreen} />
      <Tab.Screen name="Calls" component={CallLogScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;

// import React from 'react';
// import { createMaterialBottomTabNavigator } from '@react-navigation/material-bottom-tabs';
// import FontAwesome from 'react-native-vector-icons/FontAwesome';
// import {
//   Provider as PaperProvider,
//   DefaultTheme,
// } from 'react-native-paper';

// import HomeScreen from '../screens/HomeScreen';
// import ChatDashboardScreen from '../screens/ChatDashboardScreen';
// import ProfileScreen from '../screens/ProfileScreen';

// const Tab = createMaterialBottomTabNavigator();

// const theme = {
//   ...DefaultTheme,
//   colors: {
//     ...DefaultTheme.colors,
//     primary: '#25D366', 
//     background: '#1A2639',
//     text: '#ffffff',
//   },
// };

// const BottomTabNavigator = () => {
//   return (
//     <PaperProvider theme={theme}>
//       <Tab.Navigator
//         initialRouteName="Home"
//         activeColor="#ffffff"
//         inactiveColor="#9E9E9E"
//         shifting={true}
//         barStyle={{
//           backgroundColor: '#1A2639',
//           borderTopLeftRadius: 16,
//           borderTopRightRadius: 16,
//           elevation: 8,
//           overflow: 'hidden',
//         }}
//       >
//         <Tab.Screen
//           name="Home"
//           component={HomeScreen}
//           options={{
//             tabBarLabel: 'Chats',
//             tabBarIcon: ({ color }:any) => (
//               <FontAwesome name="comments" color={color} size={22} />
//             ),
//           }}
//         />
//         <Tab.Screen
//           name="Calls"
//           component={ChatDashboardScreen}
//           options={{
//             tabBarLabel: 'Calls',
//             tabBarIcon: ({ color }:any) => (
//               <FontAwesome name="phone" color={color} size={22} />
//             ),
//           }}
//         />
//         <Tab.Screen
//           name="Profile"
//           component={ProfileScreen}
//           options={{
//             tabBarLabel: 'Profile',
//             tabBarIcon: ({ color }:any) => (
//               <FontAwesome name="user" color={color} size={22} />
//             ),
//           }}
//         />
//       </Tab.Navigator>
//     </PaperProvider>
//   );
// };

// export default BottomTabNavigator;
