import { FormErrors, RegisterData, LoginData, VerifyOTPData, ForgotPasswordData, ResetPasswordData } from '@/types/authTypes';

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/(?=.*\d)/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/(?=.*[@$!%*?&])/.test(password)) {
    errors.push('Password must contain at least one special character (@$!%*?&)');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validatePhoneNumber = (phoneNumber: string): boolean => {
  const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
  return phoneRegex.test(phoneNumber);
};

export const validateOTP = (otp: string): boolean => {
  return /^\d{6}$/.test(otp);
};

export const validateRegisterForm = (data: RegisterData): { isValid: boolean; errors: FormErrors } => {
  const errors: FormErrors = {};
  
  // Validate name
  if (!data.name.trim()) {
    errors.fullName = 'Full name is required';
  } else if (data.name.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters long';
  }
  
  // Validate email
  if (!data.email.trim()) {
    errors.email = 'Email is required';
  } else if (!validateEmail(data.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  // Validate password
  if (!data.password) {
    errors.password = 'Password is required';
  } else {
    const passwordValidation = validatePassword(data.password);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.errors.join(', ');
    }
  }
  
  // Validate phone number (optional)
  if (data.phoneNumber && data.phoneNumber.trim() && !validatePhoneNumber(data.phoneNumber)) {
    errors.phoneNumber = 'Please enter a valid phone number';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateLoginForm = (data: LoginData): { isValid: boolean; errors: FormErrors } => {
  const errors: FormErrors = {};
  
  // Validate identifier (email or phone)
  if (!data.identifier.trim()) {
    errors.email = 'Email or phone number is required';
  } else if (!validateEmail(data.identifier) && !validatePhoneNumber(data.identifier)) {
    errors.email = 'Please enter a valid email address or phone number';
  }
  
  // Validate password
  if (!data.password) {
    errors.password = 'Password is required';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateOTPForm = (data: VerifyOTPData): { isValid: boolean; errors: FormErrors } => {
  const errors: FormErrors = {};
  
  // Validate email
  if (!data.email.trim()) {
    errors.email = 'Email is required';
  } else if (!validateEmail(data.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  // Validate OTP
  if (!data.otp.trim()) {
    errors.submit = 'OTP is required';
  } else if (!validateOTP(data.otp)) {
    errors.submit = 'Please enter a valid 6-digit OTP';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateForgotPasswordForm = (data: ForgotPasswordData): { isValid: boolean; errors: FormErrors } => {
  const errors: FormErrors = {};
  
  // Validate email
  if (!data.email.trim()) {
    errors.email = 'Email is required';
  } else if (!validateEmail(data.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateResetPasswordForm = (data: ResetPasswordData): { isValid: boolean; errors: FormErrors } => {
  const errors: FormErrors = {};
  
  // Validate email
  if (!data.email.trim()) {
    errors.email = 'Email is required';
  } else if (!validateEmail(data.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  // Validate OTP
  if (!data.otp.trim()) {
    errors.submit = 'OTP is required';
  } else if (!validateOTP(data.otp)) {
    errors.submit = 'Please enter a valid 6-digit OTP';
  }
  
  // Validate new password
  if (!data.newPassword) {
    errors.password = 'New password is required';
  } else {
    const passwordValidation = validatePassword(data.newPassword);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.errors.join(', ');
    }
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const formatPhoneNumber = (phoneNumber: string): string => {
  // Remove all non-digit characters
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  // Add + prefix if not present and number starts with country code
  if (cleaned.length > 10 && !phoneNumber.startsWith('+')) {
    return `+${cleaned}`;
  }
  
  return cleaned;
};

export const sanitizeEmail = (email: string): string => {
  return email.trim().toLowerCase();
}; 