import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Vibration,
  Animated,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { styles } from './AuthScreen.style';
import { useTheme } from '../../utils/themeHelper';
import { FormErrors, validateForm } from '../../helpers/authValidationCheck';
import { authApi } from '../../api/authApi';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type AuthScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Auth'>;

interface FormData {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  identifier: string;
}

interface AuthScreenProps {}

const AuthScreen: React.FC<AuthScreenProps> = () => {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const theme = useTheme();
  
  // State management
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
    identifier: '',
  });
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  const errorPatterns = [
    { patterns: ['already exists', 'already registered'], field: 'email', message: 'This email is already registered', signUp: true },
    { patterns: ['invalid', 'not found'], field: 'email', message: 'Invalid email address', signUp: true },
    { patterns: ['already exists', 'already registered'], field: 'phoneNumber', message: 'This phone number is already registered', signUp: true },
    { patterns: ['invalid'], field: 'phoneNumber', message: 'Invalid phone number', signUp: true },
    { patterns: ['incorrect', 'wrong', 'invalid'], field: 'password', message: 'Incorrect password' },
    { patterns: ['not verified', 'verification'], field: 'email', message: 'Please verify your account first', signUp: true },
    { patterns: ['not verified', 'verification'], field: 'identifier', message: 'Please verify your account first', signUp: false },
    { patterns: ['blocked', 'suspended'], field: 'email', message: 'Your account has been suspended', signUp: true },
    { patterns: ['blocked', 'suspended'], field: 'identifier', message: 'Your account has been suspended', signUp: false },
    { patterns: ['user not found', 'account not found', 'no account found'], field: 'identifier', message: 'Account not found with this email/phone', signUp: false },
  ];

  const triggerButtonShake = useCallback(() => {
    shakeAnimation.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnimation]);

  const clearFieldError = useCallback((field: string) => {
    setErrors(prev => {
      if (prev[field as keyof FormErrors]) {
        const newErrors = { ...prev };
        delete newErrors[field as keyof FormErrors];
        return newErrors;
      }
      return prev;
    });
  }, []);

  const handleInputChange = useCallback((field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    clearFieldError(field);
  }, [clearFieldError]);

  const handleFocus = useCallback((field: string) => {
    setFocusedField(field);
    clearFieldError(field);
  }, [clearFieldError]);

  const handleBlur = useCallback(() => {
    setFocusedField(null);
  }, []);

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword(prev => !prev);
  }, []);

  const mapBackendError = useCallback((errorMessage: string): Partial<FormErrors> => {
    const message = errorMessage.toLowerCase();
    for (const patternObj of errorPatterns) {
      if (patternObj.signUp === undefined || patternObj.signUp === isSignUp) {
        if (patternObj.patterns.some(p => message.includes(p))) {
          return { [patternObj.field]: patternObj.message || errorMessage };
        }
      }
    }

    if (isSignUp) {
      return { email: errorMessage };
    } else {
      return { identifier: errorMessage };
    }
  }, [isSignUp]);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;
    setErrors({});
    const validationErrors = validateForm(formData, isSignUp);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      Vibration.vibrate([0, 200, 50, 200]);
      triggerButtonShake();
      return;
    }

    setIsSubmitting(true);

    try {
      if (isSignUp) {
        await authApi.register({
          name: formData.fullName,
          email: formData.email,
          password: formData.password,
          phoneNumber: formData.phoneNumber || null,
        });
        navigation.navigate('VerifyOTP', { email: formData.email });
        Vibration.vibrate(50); 
      } else {
        await authApi.login({
          identifier: formData.identifier,
          password: formData.password,
        });
        navigation.navigate('Dashboard');
        Vibration.vibrate(50);
      }
      
    } catch (error: any) {
      console.error('Error response:', error.response?.data);
      
      let errorMessage = 'An unexpected error occurred. Please try again.';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      const mappedErrors = mapBackendError(errorMessage);
      setErrors(mappedErrors);
      
      Vibration.vibrate([0, 200, 100, 200]);
      triggerButtonShake();
      
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, isSignUp, isSubmitting, navigation, triggerButtonShake, mapBackendError]);

  const toggleAuthMode = useCallback(() => {
    setIsSignUp(prev => !prev);
    setFormData({
      fullName: '',
      email: '',
      password: '',
      phoneNumber: '',
      identifier: '',
    });
    setErrors({});
    setFocusedField(null);
    setShowPassword(false);
  }, []);

  const navigateToForgotPassword = useCallback(() => {
    navigation.navigate('ForgotPassword');
  }, [navigation]);

  const renderInput = useCallback((
    field: string,
    placeholder: string,
    label: string,
    keyboardType: any = 'default',
    secureTextEntry = false
  ) => {
    const hasError = !!errors[field as keyof FormErrors];
    const errorMessage = errors[field as keyof FormErrors];
    const isFocused = focusedField === field;
    const currentValue = formData[field as keyof FormData];
    
    
    return (
      <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: theme.onSurfaceVariant }]}>
          {label}
        </Text>
        <View style={[
          styles.inputWrapper,
          {
            backgroundColor: theme.inputBackground,
            borderColor: hasError 
              ? '#FF5252' 
              : isFocused 
                ? theme.primary 
                : theme.border,
            borderWidth: hasError ? 1.5 : 1,
          }
        ]}>
          <TextInput
            style={[styles.input, { color: theme.onSurface }]}
            placeholder={placeholder}
            placeholderTextColor={theme.placeholder}
            keyboardType={keyboardType}
            autoCapitalize={secureTextEntry ? 'none' : field === 'email' || field === 'identifier' ? 'none' : 'words'}
            secureTextEntry={secureTextEntry && !showPassword}
            value={currentValue}
            onChangeText={(text) => {
              handleInputChange(field, text);
            }}
            onFocus={() => {
              handleFocus(field);
            }}
            onBlur={handleBlur}
            editable={!isSubmitting}
            returnKeyType={secureTextEntry ? 'done' : 'next'}
            autoCorrect={false}
          />
          {secureTextEntry && (
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={togglePasswordVisibility}
              disabled={isSubmitting}
            >
              <Icon
                name={showPassword ? 'eye-off' : 'eye'}
                size={24}
                color={theme.onSurfaceVariant}
              />
            </TouchableOpacity>
          )}
        </View>
        {hasError && errorMessage && (
          <Text style={[styles.errorText, { color: '#FF5252' }]}>
            {errorMessage}
          </Text>
        )}
      </View>
    );
  }, [
    errors,
    focusedField,
    formData,
    theme,
    showPassword,
    isSubmitting,
    handleInputChange,
    handleFocus,
    handleBlur,
    togglePasswordVisibility
  ]);

  const buttonText = useMemo(() => {
    if (isSubmitting) {
      return isSignUp ? 'Creating Account...' : 'Signing In...';
    }
    return isSignUp ? 'Create Account' : 'Sign In';
  }, [isSubmitting, isSignUp]);

  // Memoized button style
  const buttonStyle = useMemo(() => [
    styles.submitButton,
    {
      backgroundColor: isSubmitting 
        ? (theme.primaryVariant || theme.primary + '80') 
        : theme.primary,
      opacity: isSubmitting ? 0.8 : 1,
    }
  ], [isSubmitting, theme]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <Pressable style={[styles.logoCircle, { backgroundColor: theme.primary }]}>
                <Text style={styles.logoText}>A</Text>
              </Pressable>
              <Text style={[styles.appName, { color: theme.onSurface }]}>Welcome</Text>
              <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>
                {isSignUp ? 'Create your account to get started' : 'Sign in to your account'}
              </Text>
            </View>
          </View>

          <View style={[styles.formContainer, { backgroundColor: theme.surface }]}>
            <View style={styles.formHeader}>
              <Text style={[styles.formTitle, { color: theme.onSurface }]}>
                {isSignUp ? 'Sign Up' : 'Sign In'}
              </Text>
            </View>

            <View style={styles.form}>
              {isSignUp && renderInput('fullName', 'John Doe', 'Full Name')}
              
              {isSignUp
                ? renderInput('email', 'your@email.com', 'Email Address', 'email-address')
                : renderInput('identifier', 'Email or Phone Number', 'Email or Phone Number', 'default')
              }
              
              {isSignUp && renderInput('phoneNumber', '1234567890', 'Phone Number (Optional)', 'phone-pad')}
              
              {renderInput('password', '••••••••', 'Password', 'default', true)}

              {!isSignUp && (
                <TouchableOpacity 
                  style={styles.forgotPassword}
                  onPress={navigateToForgotPassword}
                  disabled={isSubmitting}
                >
                  <Text style={[
                    styles.forgotPasswordText, 
                    { 
                      color: theme.primary,
                      opacity: isSubmitting ? 0.5 : 1 
                    }
                  ]}>
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Animated.View style={{ transform: [{ translateX: shakeAnimation }] }}>
              <TouchableOpacity
                style={buttonStyle}
                onPress={handleSubmit}
                activeOpacity={0.9}
                disabled={isSubmitting}
              >
                <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>
                  {buttonText}
                </Text>
              </TouchableOpacity>
            </Animated.View>

            <View style={styles.toggleContainer}>
              <Text style={[styles.toggleText, { color: theme.onSurfaceVariant }]}>
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}
              </Text>
              <TouchableOpacity 
                onPress={toggleAuthMode} 
                disabled={isSubmitting}
              >
                <Text style={[
                  styles.toggleButton, 
                  { 
                    color: theme.primary, 
                    opacity: isSubmitting ? 0.5 : 1 
                  }
                ]}>
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default AuthScreen;