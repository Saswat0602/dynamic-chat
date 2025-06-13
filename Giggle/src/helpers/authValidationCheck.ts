export interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  phoneNumber?: string;
  otp?: string;
}

export const validateEmail = (email: string): string | null => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email.trim()) {
    return 'Email is required';
  }
  if (!emailRegex.test(email)) {
    return 'Please enter a valid email address';
  }
  return null;
};

export const validatePassword = (password: string): string | null => {
  if (!password) {
    return 'Password is required';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/(?=.*[A-Z])/.test(password)) {
    return 'Password must contain at least one uppercase letter';
  }
  if (!/(?=.*\d)/.test(password)) {
    return 'Password must contain at least one number';
  }
  if (!/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(password)) {
    return 'Password must contain at least one special character';
  }
  return null;
};

export const validatePhoneNumber = (phoneNumber: string): string | null => {
  const cleanPhone = phoneNumber.replace(/\D/g, '');
  if (!phoneNumber.trim()) {
    return 'Phone number is required';
  }
  if (cleanPhone.length !== 10) {
    return 'Phone number must be exactly 10 digits';
  }
  return null;
};

export const validateFullName = (fullName: string): string | null => {
  if (!fullName.trim()) {
    return 'Full name is required';
  }
  if (fullName.trim().length < 2) {
    return 'Full name must be at least 2 characters long';
  }
  if (!/^[a-zA-Z\s]+$/.test(fullName.trim())) {
    return 'Full name can only contain letters and spaces';
  }
  return null;
};

export const validateOTP = (otp: string[]): string | null => {
  const otpString = otp.join('');
  if (otpString.length !== 6) {
    return 'Please enter all 6 digits of the OTP';
  }
  if (!/^\d+$/.test(otpString)) {
    return 'OTP must contain only numbers';
  }
  return null;
};

export const validateForgotPasswordEmail = (email: string): string | null => {
  const emailError = validateEmail(email);
  if (emailError) {
    return emailError;
  }
  return null;
};

export const validateForm = (formData: {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
}, isSignUp: boolean): FormErrors => {
  const newErrors: FormErrors = {};

  const emailError = validateEmail(formData.email);
  if (emailError) newErrors.email = emailError;

  const passwordError = validatePassword(formData.password);
  if (passwordError) newErrors.password = passwordError;

  if (isSignUp) {
    const fullNameError = validateFullName(formData.fullName);
    if (fullNameError) newErrors.fullName = fullNameError;

    if (formData.phoneNumber) {
      const phoneError = validatePhoneNumber(formData.phoneNumber);
      if (phoneError) newErrors.phoneNumber = phoneError;
    }
  }

  return newErrors;
};
