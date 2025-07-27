import api from './api';

export const userApi = {
  searchUsers: async (q: string, skip = 0, take = 20) => {
    const response = await api.get(`/users/search?q=${encodeURIComponent(q)}&skip=${skip}&take=${take}`);
    return response.data;
  },
};

export const updateUserProfile = async (data: {
  name?: string;
  bio?: string;
  profilePicture?: string;
  gender?: string;
  birthday?: string;
  location?: string;
  website?: string;
  coverTheme?: string;
}) => {
  const response = await api.patch('/users/me', data);
  return response.data;
};

export const uploadProfilePicture = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  let url = null;
  let cloudinaryError = null;
  let imagekitError = null;
  try {
    const cloudinaryRes = await api.post('/cloudinary/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    if (cloudinaryRes.data && (cloudinaryRes.data.url || cloudinaryRes.data.secure_url)) {
      url = cloudinaryRes.data.url || cloudinaryRes.data.secure_url;
    }
  } catch (err) {
    cloudinaryError = err;
  }
  if (!url) {
    try {
      const imagekitRes = await api.post('/imagekit/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (imagekitRes.data && (imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl)) {
        url = imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl;
      }
    } catch (err) {
      imagekitError = err;
    }
  }
  if (!url) {
    throw new Error('Failed to upload image to both Cloudinary and ImageKit. ' + (cloudinaryError || imagekitError));
  }
  return { url };
};
