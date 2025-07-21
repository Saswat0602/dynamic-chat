'use client';
import React, { useState, useRef, ChangeEvent, ComponentType } from 'react';
import { Camera, X, Upload, Eye, Trash2, Phone, Mail, MapPin, Globe, Calendar, User, LogOut } from 'lucide-react';
import Image from 'next/image';
import { EditableInfoItem, InfoItem } from './ProfileHelperComponents';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import { useRouter } from 'next/navigation';
import { authApi } from '@/api/authApi';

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

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target && typeof e.target.result === 'string') {
          setCurrentImage(e.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
    setShowImageModal(false);
  };

  const handleRemovePhoto = () => {
    setCurrentImage(`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=25D366&color=fff&size=200`);
    setShowImageModal(false);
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Profile Photo</h3>
          <button
            onClick={() => setShowImageModal(false)}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-4 space-y-2">
          <button
            onClick={() => {
              setShowProfileViewer(true);
              setShowImageModal(false);
            }}
            className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left"
          >
            <Eye size={20} className="text-gray-500" />
            <span className="text-gray-700">View photo</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left"
          >
            <Camera size={20} className="text-gray-500" />
            <span className="text-gray-700">Take photo</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left"
          >
            <Upload size={20} className="text-gray-500" />
            <span className="text-gray-700">Upload photo</span>
          </button>
          <button
            onClick={handleRemovePhoto}
            className="w-full flex items-center gap-3 p-3 hover:bg-red-50 rounded-lg transition-colors text-red-600 text-left"
          >
            <Trash2 size={20} />
            <span>Remove photo</span>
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
          <p className="text-gray-300 text-sm">{user?.bio || ''}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full min-h-screen flex flex-col items-center md:items-start justify-start w-full px-2 sm:px-8 pb-8" style={{ background: 'var(--surface-variant)', color: 'var(--on-background)', minHeight: '100vh' }}>
      {/* Profile Image, Name, Status - Left-aligned */}
      <div className="flex flex-col items-center md:items-start w-full pt-8 pb-4">
        <div className="relative">
          <Image
            src={currentImage}
            alt={user?.name || 'User'}
            width={96}
            height={96}
            className="w-24 h-24 rounded-full object-cover shadow-md border-4"
            style={{ borderColor: 'var(--primary)' }}
            onClick={() => setShowImageModal(true)}
          />
          <button
            onClick={() => setShowImageModal(true)}
            className="absolute bottom-1 right-1 bg-[var(--primary)] hover:bg-[var(--primary-variant)] text-white p-1.5 rounded-full shadow border border-white"
          >
            <Camera size={15} />
          </button>
        </div>
        <h2 className="text-xl font-semibold mt-3 text-center" style={{ color: 'var(--on-surface)' }}>{user?.name || 'User'}</h2>
        <p className="text-xs mt-1 text-center" style={{ color: 'var(--on-surface-variant)' }}>{user?.bio || ''}</p>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-2 h-2 rounded-full" style={{ background: 'var(--success)' }}></div>
          <span className="text-xs" style={{ color: 'var(--on-surface-variant)' }}>{user?.statusMessage || 'Online'}</span>
        </div>
      </div>
      {/* Single Card for All Info */}
      <div className="w-full max-w-md bg-[var(--surface)] rounded-2xl shadow-lg border border-[var(--border)] overflow-hidden flex flex-col mt-2" style={{ minHeight: 0, width: '100%' }}>
        {/* Contact Information */}
        <div className="px-6 pt-5 pb-1">
          <h3 className="text-xs font-semibold text-[var(--on-surface-variant)] mb-2">Contact Information</h3>
        </div>
        <InfoItem icon={Mail} label="Email" value={user?.email || ''} />
        <InfoItem icon={Phone} label="Phone" value={user?.phoneNumber || ''} />
        {/* Personal Information */}
        <div className="px-6 pt-5 pb-1">
          <h3 className="text-xs font-semibold text-[var(--on-surface-variant)] mb-2">Personal Information</h3>
        </div>
        <EditableInfoItem icon={User} label="Gender" value={user?.gender || ''} />
        <EditableInfoItem icon={Calendar} label="Birthday" value={user?.birthday || ''} />
        <EditableInfoItem icon={MapPin} label="Location" value={user?.location || ''} />
        <EditableInfoItem icon={Globe} label="Website" value={user?.website || ''} link={user?.website || undefined} />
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
      {/* Logout Text Link just below the card */}
      <div className="w-full max-w-md mt-8" style={{ width: '100%' }}>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-red-600 font-semibold text-base hover:underline focus:outline-none bg-transparent border-none ml-2"
          disabled={isLoggingOut}
          style={{ background: 'none', boxShadow: 'none' }}
        >
          <LogOut size={18} className="text-red-600" />
          {isLoggingOut ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </div>
  );
};

export default ProfileView;
