export interface UserResponse {
  id: number;
  email: string;
  name: string;
  isActive: boolean;
  profilePicture?: string;
  fcmToken?: string;
}

export interface CachedUser {
  id: number;
  email: string;
  isActive: boolean;
  password: string;
}

export interface UserContact {
  id: number;
  name: string;
  phoneNumber: string;
  profilePicture?: string;
  username?: string;
} 