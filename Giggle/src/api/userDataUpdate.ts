import api from './api';
import { store } from '../redux/store';
import { updateUserData } from '../redux/slices/authSlice';

// Update user profile (name, bio, profilePicture)
export const updateUserProfile = async (data: {
    name?: string;
    bio?: string;
    profilePicture?: string;
}) => {
    console.log(data, "data in updateUserProfile");
    const response = await api.patch('/users/me', data);
    if (response.data && response.data.user) {
        store.dispatch(updateUserData(response.data.user));
    } else if (response.data) {
        store.dispatch(updateUserData(response.data));
    }
    return response;
};

// Try uploading to both Cloudinary and ImageKit, use the first successful URL
export const uploadProfilePicture = async (file: any) => {
    const formData = new FormData();
    formData.append('file', file);

    let url = null;
    let cloudinaryError = null;
    let imagekitError = null;

    // Try Cloudinary
    try {
        const cloudinaryRes = await api.post('/cloudinary/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (cloudinaryRes.data && (cloudinaryRes.data.url || cloudinaryRes.data.secure_url)) {
            url = cloudinaryRes.data.url || cloudinaryRes.data.secure_url;
        }
    } catch (err) {
        console.log(err, "Error in Cloudinary upload");
        cloudinaryError = err;
    }

    // If Cloudinary failed, try ImageKit
    // if (!url) {
    //     try {
    //         const imagekitRes = await api.post('/imagekit/upload', formData, {
    //             headers: { 'Content-Type': 'multipart/form-data' },
    //         });
    //         if (imagekitRes.data && (imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl)) {
    //             url = imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl;
    //         }
    //     } catch (err) {
    //         imagekitError = err;
    //     }
    // }

    if (!url) {
        console.log(cloudinaryError, "cloudinaryError")
        console.log(imagekitError, "imagekitError")
        throw new Error('Failed to upload image to both Cloudinary and ImageKit. ' + (cloudinaryError || imagekitError));
    }

    return { url };
};

// Update user online status
export const updateUserOnlineStatus = async (isOnline: boolean) => {
    try {
        const response = await api.patch('/users/me/status', {
            isOnline,
            lastSeen: isOnline ? undefined : new Date().toISOString(),
        });
        return response.data;
    } catch (error) {
        console.error('Error updating user online status:', error);
        throw error;
    }
};
