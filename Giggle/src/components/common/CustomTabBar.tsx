import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Dimensions } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../utils/themeHelper';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const { width } = Dimensions.get('window');
const TAB_BAR_HEIGHT = 60;
const TAB_COUNT = 3;

const icons = [
  { name: 'comment', label: 'Chat' },
  { name: 'phone', label: 'Calls' },
  { name: 'user', label: 'Profile' },
];

const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const indicatorPosition = useSharedValue(state.index * (width / TAB_COUNT));

  React.useEffect(() => {
    indicatorPosition.value = withSpring(state.index * (width / TAB_COUNT), { damping: 15 });
  }, [state.index]);

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorPosition.value }],
  }));

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.tabBarBackground,
          borderTopColor: theme.outline,
          shadowColor: theme.shadow,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.indicator,
          animatedIndicatorStyle,
          {
            backgroundColor: theme.tabBarActive,
            width: width / TAB_COUNT - 32,
            left: 16,
            opacity: 0.12,
          },
        ]}
      />
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const icon = icons[index];

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            onPress={onPress}
            style={styles.tab}
            activeOpacity={0.8}
          >
            <FontAwesome
              name={icon.name}
              size={22}
              color={isFocused ? theme.tabBarActive : theme.tabBarInactive}
            />
            {isFocused && <Text
              style={[
                // styles.label,
                {
                  color: isFocused ? theme.tabBarActive : theme.tabBarInactive,
                  fontWeight: '700',
                  fontSize: isFocused ? 14 : 12,
                },
              ]}
            >
              {icon.label}
            </Text>}

          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    position: 'relative',
    left: 0,
    right: 0,
    bottom: 0,
    height: TAB_BAR_HEIGHT,
    borderTopWidth: 1,
    alignItems: 'stretch',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 10,
    width: '100%',

  },
  indicator: {
    position: 'absolute',
    top: 10,
    height: TAB_BAR_HEIGHT - 20,
    borderRadius: 20,
    zIndex: 1,
    alignSelf: 'center',

  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    height: '100%',
    flexDirection: "row",
    gap: 7
  },

});

export default CustomTabBar; 