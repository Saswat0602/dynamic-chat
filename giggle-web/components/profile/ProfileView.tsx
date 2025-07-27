'use client';
import React, { useState, useRef, ChangeEvent, ComponentType } from 'react';
import { Camera, X, Upload, Eye, Trash2, Phone, Mail, MapPin, Globe, Calendar, User, LogOut, Edit3, Save, Loader } from 'lucide-react';
import Image from 'next/image';
import { EditableInfoItem, InfoItem } from './ProfileHelperComponents';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import { useRouter } from 'next/navigation';
import { authApi } from '@/api/authApi';
import { updateUserData } from '@/redux/slices/authSlice';
import api from '@/api/api';
import { useDispatch } from 'react-redux';

export type InfoItemProps = {
  icon: ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
  link?: string;
};

const ProfileView = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showProfileViewer, setShowProfileViewer] = useState(false);
  const [currentImage, setCurrentImage] = useState<string>(user?.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=25D366&color=fff&size=200`);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const dispatch = useDispatch();
  const [editField, setEditField] = useState<'name' | 'bio' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  // PATCH user profile
  const handleSaveEdit = async () => {
    if (!editField || !editValue.trim()) return;
    setEditLoading(true);
    try {
      const payload: any = {};
      if (editField === 'name') payload.name = editValue.trim();
      if (editField === 'bio') payload.bio = editValue.trim();
      const response = await api.patch('/users/me', payload);
      if (response.data && response.data.user) {
        dispatch(updateUserData(response.data.user));
      } else if (response.data) {
        dispatch(updateUserData(response.data));
      }
      setEditField(null);
    } catch (e) {
      alert('Failed to update profile. Please try again.');
    } finally {
      setEditLoading(false);
    }
  };

  // Upload profile picture
  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageUploading(true);
      try {
        const formData = new FormData();
        formData.append('file', file);
        let url = null;
        try {
          const cloudinaryRes = await api.post('/cloudinary/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
          if (cloudinaryRes.data && (cloudinaryRes.data.url || cloudinaryRes.data.secure_url)) {
            url = cloudinaryRes.data.url || cloudinaryRes.data.secure_url;
          }
        } catch {}
        if (!url) {
          try {
            const imagekitRes = await api.post('/imagekit/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            if (imagekitRes.data && (imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl)) {
              url = imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl;
            }
          } catch {}
        }
        if (!url) throw new Error('Failed to upload image.');
        const response = await api.patch('/users/me', { profilePicture: url });
        if (response.data && response.data.user) {
          dispatch(updateUserData(response.data.user));
          setCurrentImage(response.data.user.profilePicture);
        } else if (response.data) {
          dispatch(updateUserData(response.data));
          setCurrentImage(response.data.profilePicture);
        }
      } catch (e) {
        alert('Failed to upload image. Please try again.');
      } finally {
        setImageUploading(false);
        setShowImageModal(false);
      }
    }
  };

  const handleRemovePhoto = async () => {
    setImageUploading(true);
    try {
      const defaultImage = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=25D366&color=fff&size=200`;
      const response = await api.patch('/users/me', { profilePicture: '' });
      if (response.data && response.data.user) {
        dispatch(updateUserData(response.data.user));
      } else if (response.data) {
        dispatch(updateUserData(response.data));
      }
      setCurrentImage(defaultImage);
    } catch (e) {
      alert('Failed to remove photo. Please try again.');
    } finally {
      setImageUploading(false);
      setShowImageModal(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
      router.push('/auth');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const ImageModal = () => (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', backdropFilter: 'blur(10px)' }}>
      <div className="rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" style={{ backgroundColor: 'var(--surface)' }}>
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="text-xl font-semibold" style={{ color: 'var(--on-surface)' }}>Profile Photo</h3>
          <button
            onClick={() => setShowImageModal(false)}
            className="p-2 rounded-full transition-colors"
            style={{ backgroundColor: 'var(--surface-variant)' }}
          >
            <X size={20} style={{ color: 'var(--on-surface-variant)' }} />
          </button>
        </div>
        <div className="p-4 space-y-1">
          <button
            onClick={() => {
              setShowProfileViewer(true);
              setShowImageModal(false);
            }}
            className="w-full flex items-center gap-4 p-4 rounded-xl transition-colors text-left hover:opacity-80"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            disabled={imageUploading}
          >
                         <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--primary)', opacity: 0.2 }}>
               <Eye size={20} style={{ color: 'var(--primary)' }} />
             </div>
            <span className="font-medium" style={{ color: 'var(--on-surface)' }}>View photo</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-4 p-4 rounded-xl transition-colors text-left hover:opacity-80"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            disabled={imageUploading}
          >
                         <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--success)', opacity: 0.2 }}>
               <Upload size={20} style={{ color: 'var(--success)' }} />
             </div>
            <span className="font-medium" style={{ color: 'var(--on-surface)' }}>Upload photo</span>
          </button>
          <button
            onClick={handleRemovePhoto}
            className="w-full flex items-center gap-4 p-4 rounded-xl transition-colors text-left hover:opacity-80"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            disabled={imageUploading}
          >
                         <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--error)', opacity: 0.2 }}>
               <Trash2 size={20} style={{ color: 'var(--error)' }} />
             </div>
            <span className="font-medium" style={{ color: 'var(--error)' }}>Remove photo</span>
          </button>
        </div>
      </div>
    </div>
  );

  const ProfileViewer = () => (
    <div className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50 p-4">
      <div className="relative max-w-md w-full">
        <button
          onClick={() => setShowProfileViewer(false)}
          className="absolute -top-12 right-0 p-2 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors text-white"
        >
          <X size={24} />
        </button>
        <Image
          src={currentImage}
          alt="Profile"
          width={500}
          height={500}
          className="w-full h-auto object-contain rounded-lg shadow-2xl"
        />
        <div className="absolute bottom-4 left-4 right-4 text-center">
          <h3 className="text-white text-xl font-semibold mb-2">{user?.name || 'User'}</h3>
          <p className="text-gray-300 text-sm">{user?.bio || 'No bio added yet'}</p>
        </div>
      </div>
    </div>
  );

  // Edit Modal
  const EditModal = () => (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', backdropFilter: 'blur(10px)' }}>
      <div className="rounded-2xl shadow-2xl w-full max-w-md p-6 relative" style={{ backgroundColor: 'var(--surface)' }}>
        <button 
          onClick={() => setEditField(null)} 
          className="absolute top-4 right-4 p-2 rounded-full transition-colors"
          style={{ backgroundColor: 'var(--surface-variant)' }}
        >
          <X size={20} style={{ color: 'var(--on-surface-variant)' }} />
        </button>
        <h3 className="text-xl font-semibold mb-6" style={{ color: 'var(--on-surface)' }}>
          Edit {editField === 'name' ? 'Name' : 'Bio'}
        </h3>
        <div className="mb-6">
          {editField === 'bio' ? (
            <textarea
              className="w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              style={{ 
                borderColor: 'var(--border)', 
                backgroundColor: 'var(--input-background)', 
                color: 'var(--on-surface)'
              }}
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              placeholder="Tell others about yourself..."
              maxLength={139}
              rows={4}
              autoFocus
            />
          ) : (
            <input
              className="w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              style={{ 
                borderColor: 'var(--border)', 
                backgroundColor: 'var(--input-background)', 
                color: 'var(--on-surface)'
              }}
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              placeholder="Enter your name"
              autoFocus
            />
          )}
          {editField === 'bio' && (
            <div className="flex justify-between items-center mt-2">
              <span className="text-sm" style={{ color: 'var(--on-surface-variant)' }}>Maximum 139 characters</span>
              <span className="text-sm" style={{ color: 'var(--on-surface-variant)' }}>{editValue.length}/139</span>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3">
          <button 
            onClick={() => setEditField(null)} 
            className="px-6 py-2.5 rounded-xl font-medium transition-colors"
            style={{ backgroundColor: 'var(--surface-variant)', color: 'var(--on-surface-variant)' }}
            disabled={editLoading}
          >
            Cancel
          </button>
          <button 
            onClick={handleSaveEdit} 
            className="px-6 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
            disabled={editLoading || !editValue.trim()}
          >
            {editLoading ? (
              <>
                <Loader size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div 
      className="min-h-screen w-full p-4"
      style={{ background: 'var(--background)' }}
    >
      <div className="max-w-2xl mx-auto w-full">
        {/* Header */}
        <div className="rounded-2xl shadow-lg overflow-hidden mb-6" style={{ backgroundColor: 'var(--surface)' }}>
          <div 
            className="h-32 md:h-40 relative"
            style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-variant) 100%)' }}
          ></div>
          <div className="relative px-4 md:px-6 pb-6">
            {/* Profile Image */}
            <div className="absolute -top-12 md:-top-16 left-4 md:left-6">
              <div className="relative">
                <div 
                  className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 shadow-lg overflow-hidden"
                  style={{ borderColor: 'var(--surface)', backgroundColor: 'var(--surface)' }}
                >
                  {imageUploading ? (
                    <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: 'var(--surface-variant)' }}>
                      <Loader size={24} className="animate-spin" style={{ color: 'var(--on-surface-variant)' }} />
                    </div>
                  ) : (
                    <Image
                      src={currentImage}
                      alt={user?.name || 'User'}
                      width={128}
                      height={128}
                      className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => setShowImageModal(true)}
                    />
                  )}
                </div>
                <button
                  onClick={() => setShowImageModal(true)}
                  className="absolute bottom-1 md:bottom-2 right-1 md:right-2 w-8 h-8 md:w-10 md:h-10 rounded-full shadow-lg flex items-center justify-center transition-colors"
                  style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
                  disabled={imageUploading}
                >
                  <Camera size={16} className="md:hidden" />
                  <Camera size={18} className="hidden md:block" />
                </button>
              </div>
            </div>
            
            {/* Profile Info */}
            <div className="pt-16 md:pt-20">
              <div className="flex items-center gap-2 md:gap-3 mb-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-bold" style={{ color: 'var(--on-surface)' }}>{user?.name || 'User'}</h1>
                <button
                  onClick={() => { setEditField('name'); setEditValue(user?.name || ''); }}
                  className="p-1.5 md:p-2 rounded-full transition-colors"
                  style={{ backgroundColor: 'var(--surface-variant)' }}
                >
                  <Edit3 size={14} className="md:hidden" style={{ color: 'var(--on-surface-variant)' }} />
                  <Edit3 size={16} className="hidden md:block" style={{ color: 'var(--on-surface-variant)' }} />
                </button>
              </div>
              
              <div className="flex items-start gap-2 md:gap-3 mb-4">
                <p className="flex-1 text-sm md:text-base" style={{ color: 'var(--on-surface-variant)' }}>{user?.bio || 'No bio added yet'}</p>
                <button
                  onClick={() => { setEditField('bio'); setEditValue(user?.bio || ''); }}
                  className="p-1.5 md:p-2 rounded-full transition-colors flex-shrink-0"
                  style={{ backgroundColor: 'var(--surface-variant)' }}
                >
                  <Edit3 size={14} className="md:hidden" style={{ color: 'var(--on-surface-variant)' }} />
                  <Edit3 size={16} className="hidden md:block" style={{ color: 'var(--on-surface-variant)' }} />
                </button>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 md:w-3 md:h-3 rounded-full" style={{ backgroundColor: 'var(--success)' }}></div>
                <span className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Online</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="rounded-2xl shadow-lg p-4 md:p-6 mb-4 md:mb-6" style={{ backgroundColor: 'var(--surface)' }}>
          <h2 className="text-base md:text-lg font-semibold mb-3 md:mb-4" style={{ color: 'var(--on-surface)' }}>Contact Information</h2>
          <div className="space-y-3 md:space-y-4">
            <div className="flex items-center gap-3 md:gap-4">
                             <div 
                 className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center"
                 style={{ backgroundColor: 'var(--primary)', opacity: 0.2 }}
               >
                <Mail size={16} className="md:hidden" style={{ color: 'var(--primary)' }} />
                <Mail size={18} className="hidden md:block" style={{ color: 'var(--primary)' }} />
              </div>
              <div>
                <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Email</p>
                <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.email || 'Not provided'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 md:gap-4">
                             <div 
                 className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center"
                 style={{ backgroundColor: 'var(--success)', opacity: 0.2 }}
               >
                <Phone size={16} className="md:hidden" style={{ color: 'var(--success)' }} />
                <Phone size={18} className="hidden md:block" style={{ color: 'var(--success)' }} />
              </div>
              <div>
                <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Phone</p>
                <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.phoneNumber || 'Not provided'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="rounded-2xl shadow-lg p-4 md:p-6 mb-4 md:mb-6" style={{ backgroundColor: 'var(--surface)' }}>
          <h2 className="text-base md:text-lg font-semibold mb-3 md:mb-4" style={{ color: 'var(--on-surface)' }}>Personal Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            <div className="flex items-center gap-3 md:gap-4">
                             <div 
                 className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center"
                 style={{ backgroundColor: 'var(--secondary)', opacity: 0.2 }}
               >
                <User size={16} className="md:hidden" style={{ color: 'var(--secondary)' }} />
                <User size={18} className="hidden md:block" style={{ color: 'var(--secondary)' }} />
              </div>
              <div>
                <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Gender</p>
                <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.gender || 'Not specified'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 md:gap-4">
                             <div 
                 className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center"
                 style={{ backgroundColor: 'var(--warning)', opacity: 0.2 }}
               >
                <Calendar size={16} className="md:hidden" style={{ color: 'var(--warning)' }} />
                <Calendar size={18} className="hidden md:block" style={{ color: 'var(--warning)' }} />
              </div>
              <div>
                <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Birthday</p>
                <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.birthday || 'Not specified'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 md:gap-4">
                             <div 
                 className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center"
                 style={{ backgroundColor: 'var(--error)', opacity: 0.2 }}
               >
                <MapPin size={16} className="md:hidden" style={{ color: 'var(--error)' }} />
                <MapPin size={18} className="hidden md:block" style={{ color: 'var(--error)' }} />
              </div>
              <div>
                <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Location</p>
                <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.location || 'Not specified'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 md:gap-4">
                             <div 
                 className="w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center"
                 style={{ backgroundColor: 'var(--info)', opacity: 0.2 }}
               >
                <Globe size={16} className="md:hidden" style={{ color: 'var(--info)' }} />
                <Globe size={18} className="hidden md:block" style={{ color: 'var(--info)' }} />
              </div>
              <div>
                <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Website</p>
                <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.website || 'Not specified'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Logout Button */}
        <div className="rounded-2xl shadow-lg p-4 md:p-6" style={{ backgroundColor: 'var(--surface)' }}>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 md:gap-3 p-3 md:p-4 rounded-xl transition-colors font-medium"
                         style={{ 
               backgroundColor: 'var(--error)', 
               opacity: 0.2,
               color: 'var(--error)'
             }}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <>
                <Loader size={18} className="md:hidden animate-spin" />
                <Loader size={20} className="hidden md:block animate-spin" />
                Logging out...
              </>
            ) : (
              <>
                <LogOut size={18} className="md:hidden" />
                <LogOut size={20} className="hidden md:block" />
                Logout
              </>
            )}
          </button>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Modals */}
      {showImageModal && <ImageModal />}
      {showProfileViewer && <ProfileViewer />}
      {editField && <EditModal />}
    </div>
  );
};

export default ProfileView;
