import api from './api';

// Update user profile (name, bio, profilePicture)
export const updateUserProfile = async (data: {
  name?: string;
  bio?: string;
  profilePicture?: string;
}) => {
    console.log(data, "data in updateUserProfile");
  return api.patch('/users/me', data);
};

// Upload profile picture to cloudinary
export const uploadProfilePicture = async (file: any) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/cloudinary/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
