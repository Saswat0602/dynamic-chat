import React, { useState, useRef } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { styles } from './AuthScreen.style';
import { useTheme } from '../../utils/themeHelper';

type ForgotPasswordScreenNavigationProp = StackNavigationProp<RootStackParamList, 'ForgotPassword'>;

const ForgotPasswordScreen = () => {
  const navigation = useNavigation<ForgotPasswordScreenNavigationProp>();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const inputRefs = useRef<Array<TextInput | null>>([]);
  const theme = useTheme();

  const handleGetOtp = async () => {
    if (email) {
      setShowOtpInput(true);
    }
  };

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

  const handleVerifyOtp = async () => {
    const otpString = otp.join('');
    if (otpString.length === 6) {
      try {
        navigation.navigate('Auth');
      } catch (error) {
        console.error('Error verifying OTP:', error);
      }
    }
  };

  const handleResendOtp = () => {
    setOtp(['', '', '', '', '', '']);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <View style={[styles.logoCircle, { backgroundColor: theme.primary }]}>
                <Text style={styles.logoText}>🔑</Text>
              </View>
              <Text style={[styles.appName, { color: theme.onSurface }]}>Reset Password</Text>
              <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>
                {showOtpInput 
                  ? 'Enter the 6-digit code sent to your email'
                  : 'Enter your email to receive a verification code'}
              </Text>
            </View>
          </View>

          <View style={[styles.formContainer, { backgroundColor: theme.surface }]}>
            {!showOtpInput ? (
              <>
                <View style={styles.form}>
                  <View style={styles.inputContainer}>
                    <Text style={[styles.inputLabel, { color: theme.onSurfaceVariant }]}>Email Address</Text>
                    <View style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: theme.inputBackground,
                        borderColor: focusedField === 'email' ? theme.primary : theme.border
                      }
                    ]}>
                      <TextInput
                        style={[styles.input, { color: theme.onSurface }]}
                        placeholder="your@email.com"
                        placeholderTextColor={theme.placeholder}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setEmail}
                        onFocus={() => setFocusedField('email')}
                        onBlur={() => setFocusedField(null)}
                      />
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: theme.primary }]}
                  onPress={handleGetOtp}
                  activeOpacity={0.9}
                >
                  <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>Get OTP</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.form}>
                  <View style={styles.otpContainer}>
                    {otp.map((digit, index) => (
                      <TextInput
                        key={index}
                        ref={(ref) => {
                          if (ref) {
                            inputRefs.current[index] = ref;
                          }
                        }}
                        style={[
                          styles.otpInput,
                          {
                            backgroundColor: theme.inputBackground,
                            borderColor: focusedField === `otp-${index}` ? theme.primary : theme.border,
                            color: theme.onSurface
                          }
                        ]}
                        maxLength={1}
                        keyboardType="number-pad"
                        value={digit}
                        onChangeText={(text) => handleOtpChange(text, index)}
                        onKeyPress={(e) => handleKeyPress(e, index)}
                        onFocus={() => setFocusedField(`otp-${index}`)}
                        onBlur={() => setFocusedField(null)}
                      />
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: theme.primary }]}
                  onPress={handleVerifyOtp}
                  activeOpacity={0.9}
                >
                  <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>Verify OTP</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.resendContainer}
                  onPress={handleResendOtp}
                >
                  <Text style={[styles.resendText, { color: theme.primary }]}>
                    Didn't receive the code? Resend
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={[styles.backButtonText, { color: theme.onSurfaceVariant }]}>
                Back to Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default ForgotPasswordScreen; 