import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
  Alert,
} from 'react-native';
import { useNavigation, CommonActions, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useTheme, DARK_THEME } from '../../utils/themeHelper';
import { authApi } from '../../api/authApi';

const { height } = Dimensions.get('window');

type VerifyOTPScreenNavigationProp = StackNavigationProp<RootStackParamList, 'VerifyOTP'>;
type VerifyOTPScreenRouteProp = RouteProp<RootStackParamList, 'VerifyOTP'>;

const VerifyOTPScreen = () => {
  const navigation = useNavigation<VerifyOTPScreenNavigationProp>();
  const route = useRoute<VerifyOTPScreenRouteProp>();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inputRefs = useRef<Array<TextInput | null>>([]);
  const theme = useTheme();

  const handleOtpChange = (text: string, index: number) => {
    const numericText = text.replace(/[^0-9]/g, '');
    if (numericText !== text) return;

    const newOtp = [...otp];
    newOtp[index] = numericText;
    setOtp(newOtp);

    if (numericText && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length === 6) {
      try {
        setIsLoading(true);
        const response = await authApi.verifyOTP({
          email: route.params.email,
          otp: otpString,
        });

        // Navigate to dashboard on successful verification
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'dashboard' }],
          })
        );
      } catch (error: any) {
        Alert.alert(
          'Error',
          error.response?.data?.message || 'Failed to verify OTP'
        );
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleResendOTP = async () => {
    try {
      setIsLoading(true);
      await authApi.register({
        email: route.params.email,
        password: '', // This will be handled by the backend
        name: '', // This will be handled by the backend
      });
      Alert.alert('Success', 'A new OTP has been sent to your email');
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to resend OTP'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const isOtpComplete = otp.every(digit => digit !== '');

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar 
        barStyle={theme.background === DARK_THEME.background ? "light-content" : "dark-content"} 
        backgroundColor={theme.background} 
        translucent={false}
      />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <View style={styles.scrollContainer}>
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <View style={[styles.logoCircle, { backgroundColor: theme.primary }]}>
                <Text style={styles.logoText}>✓</Text>
              </View>
              <Text style={[styles.appName, { color: theme.onSurface }]}>Verify Code</Text>
              <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>
                Enter the 6-digit verification code sent to your email
              </Text>
            </View>
          </View>

          <View style={[styles.formContainer, { backgroundColor: theme.surface }]}>
            <View style={styles.formHeader}>
              <Text style={[styles.formTitle, { color: theme.onSurface }]}>
                Enter Verification Code
              </Text>
            </View>

            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <View 
                  key={index}
                  style={[
                    styles.otpInputWrapper,
                    {
                      backgroundColor: theme.inputBackground,
                      borderColor: focusedIndex === index ? theme.primary : theme.border,
                    }
                  ]}
                >
                  <TextInput
                    ref={(ref) => {
                      inputRefs.current[index] = ref;
                    }}
                    style={[styles.otpInput, { color: theme.onSurface }]}
                    maxLength={1}
                    keyboardType="number-pad"
                    value={digit}
                    onChangeText={(text) => handleOtpChange(text, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    onFocus={() => setFocusedIndex(index)}
                    onBlur={() => setFocusedIndex(null)}
                    selectTextOnFocus
                    editable={!isLoading}
                  />
                </View>
              ))}
            </View>

            <TouchableOpacity 
              style={[
                styles.submitButton, 
                { 
                  backgroundColor: isOtpComplete ? theme.primary : theme.border,
                  opacity: isOtpComplete && !isLoading ? 1 : 0.6 
                }
              ]}
              onPress={handleVerify}
              activeOpacity={0.9}
              disabled={!isOtpComplete || isLoading}
            >
              <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>
                {isLoading ? 'Verifying...' : 'Verify Code'}
              </Text>
            </TouchableOpacity>

            <View style={styles.resendContainer}>
              <Text style={[styles.resendText, { color: theme.onSurfaceVariant }]}>
                Didn't receive the code?
              </Text>
              <TouchableOpacity 
                onPress={handleResendOTP} 
                style={styles.resendButton}
                disabled={isLoading}
              >
                <Text style={[
                  styles.resendButtonText, 
                  { 
                    color: theme.primary,
                    opacity: isLoading ? 0.6 : 1
                  }
                ]}>
                  {isLoading ? 'Sending...' : 'Resend Code'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.helpContainer}>
              <Text style={[styles.helpText, { color: theme.onSurfaceVariant }]}>
                Check your spam folder if you don't see the email
              </Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
    padding: 24,
  },
  headerSection: {
    flex: 0.8,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: height * 0.12,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
  },
  tagline: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
  },
  formContainer: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
    marginTop: -20,
  },
  formHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '600',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
    gap: 6,
  },
  otpInputWrapper: {
    width: 50,
    height: 60,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpInput: {
    width: '100%',
    height: '100%',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  resendText: {
    fontSize: 14,
    marginBottom: 8,
  },
  resendButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  resendButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  helpContainer: {
    alignItems: 'center',
  },
  helpText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default VerifyOTPScreen;