export interface User {
  id: number;
  email: string;
  name: string;
  phoneNumber?: string;
  profilePicture?: string;
  bio?: string;
  statusMessage?: string;
  isOnline: boolean;
  lastSeen?: Date;
  fcmToken?: string;
  isActive: boolean;
  createdAt: Date;
}

export interface AuthResponse {
  status: string;
  message: string;
  data: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phoneNumber?: string | null;
}

export interface LoginData {
  identifier: string; // Can be either email or phone number
  password: string;
}

export interface VerifyOTPData {
  email: string;
  otp: string;
}

export interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  phoneNumber?: string;
  submit?: string;
}
