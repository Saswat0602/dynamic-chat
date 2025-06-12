import React, { useState } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { styles } from './AuthScreen.style';
import { useTheme } from '../../utils/themeHelper';
import { authApi } from '../../api/authApi';

type AuthScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Auth'>;

interface AuthScreenProps { }

const AuthScreen: React.FC<AuthScreenProps> = () => {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
  });
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const theme = useTheme();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    try {
      setIsLoading(true);
      
      if (isSignUp) {
        console.log(authApi,"authApi=====")
        console.log (formData.fullName , formData.email ,formData.password ,formData.phoneNumber) 
        const response = await authApi.register({
          email: formData.email,
          password: formData.password,
          name: formData.fullName,
        });
        
        navigation.navigate('VerifyOTP', { email: formData.email });
      } else {
        const response = await authApi.login({
          email: formData.email,
          password: formData.password,
        });
        
        navigation.reset({
          index: 0,
          routes: [{ name: 'dashboard' }],
        });
      }
    } catch (error: any) {
      console.log(error," Error during authentication");
      Alert.alert(
        'Error',
        error.response?.data?.message || 'An error occurred during authentication'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsSignUp(!isSignUp);
    setFormData({
      fullName: '',
      email: '',
      password: '',
      phoneNumber: '',
    });
  };

  const renderInput = (
    field: string,
    placeholder: string,
    label: string,
    keyboardType: any = 'default',
    secureTextEntry = false
  ) => (
    <View style={styles.inputContainer}>
      <Text style={[styles.inputLabel, { color: theme.onSurfaceVariant }]}>{label}</Text>
      <View style={[
        styles.inputWrapper,
        {
          backgroundColor: theme.inputBackground,
          borderColor: focusedField === field ? theme.primary : theme.border
        }
      ]}>
        <TextInput
          style={[styles.input, { color: theme.onSurface }]}
          placeholder={placeholder}
          placeholderTextColor={theme.placeholder}
          keyboardType={keyboardType}
          autoCapitalize={secureTextEntry ? 'none' : 'words'}
          secureTextEntry={secureTextEntry}
          value={formData[field as keyof typeof formData]}
          onChangeText={(text) => handleInputChange(field, text)}
          onFocus={() => setFocusedField(field)}
          onBlur={() => setFocusedField(null)}
          editable={!isLoading}
        />
      </View>
    </View>
  );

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
                <Text style={styles.logoText}>A</Text>
              </View>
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
              {renderInput('email', 'your@email.com', 'Email Address', 'email-address')}
              {isSignUp && renderInput('phoneNumber', '+1 234 567 8900', 'Phone Number', 'phone-pad')}
              {renderInput('password', '••••••••', 'Password', 'default', true)}

              {!isSignUp && (
                <TouchableOpacity 
                  style={styles.forgotPassword}
                  onPress={() => navigation.navigate('ForgotPassword')}
                >
                  <Text style={[styles.forgotPasswordText, { color: theme.primary }]}>
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.submitButton, 
                { 
                  backgroundColor: theme.primary,
                  opacity: isLoading ? 0.7 : 1
                }
              ]}
              onPress={handleSubmit}
              activeOpacity={0.9}
              disabled={isLoading}
            >
              <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>
                {isLoading 
                  ? 'Please wait...' 
                  : isSignUp 
                    ? 'Create Account' 
                    : 'Sign In'
                }
              </Text>
            </TouchableOpacity>

            <View style={styles.toggleContainer}>
              <Text style={[styles.toggleText, { color: theme.onSurfaceVariant }]}>
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}
              </Text>
              <TouchableOpacity onPress={toggleAuthMode} disabled={isLoading}>
                <Text style={[styles.toggleButton, { color: theme.primary }]}>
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