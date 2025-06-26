import React, { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";
import { createStyles } from '../ChactScreen.style';

export const DateHeader = React.memo(({ text, theme }: { text: string; theme: any }) => {
    const styles = createStyles(theme);
    return (
        <View style={styles.dateHeaderContainer}>
            <View style={styles.dateHeaderBox}>
                <Text style={styles.dateHeaderText}>
                    {text}
                </Text>
            </View>
        </View>
    );
});

// Floating Date Indicator Component
export const FloatingDateIndicator = React.memo(({
    visible,
    text,
    theme
}: {
    visible: boolean;
    text: string;
    theme: any
}) => {
    const styles = createStyles(theme);
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      Animated.timing(opacity, {
        toValue: visible ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }, [visible, opacity]);

    return (
        <Animated.View
            style={[
                styles.floatingDateIndicator,
                { opacity }
            ]}
            pointerEvents="none"
        >
            <Text style={styles.floatingDateText}>
                {text}
            </Text>
        </Animated.View>
    );
});