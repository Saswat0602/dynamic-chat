import React, { useState, useMemo, useCallback } from 'react';
import { TouchableOpacity, Animated } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { styles } from '../ContactScree.style';
import { FABProps } from '../../../types/contactScreenTypes';

export const FAB: React.FC<FABProps> = React.memo(({ onPress }) => {
  const [pressed, setPressedState] = useState(false);
  const scaleAnim = useMemo(() => new Animated.Value(1), []);

  const handlePressIn = useCallback(() => {
    setPressedState(true);
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    setPressedState(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  return (
    <Animated.View style={[styles.fabContainer, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={styles.fab}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Icon name="chat" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </Animated.View>
  );
}); 