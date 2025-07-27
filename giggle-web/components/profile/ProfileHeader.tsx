import React, { useState, useRef, ChangeEvent } from 'react';
import { Camera, Edit3, Loader } from 'lucide-react';
import Image from 'next/image';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/redux/store';
import { updateUserData } from '@/redux/slices/authSlice';
import api from '@/api/api';

interface ProfileHeaderProps {
  onEditField: (field: 'name' | 'bio', value: string) => void;
  onShowImageModal: () => void;
  currentImage: string;
  setCurrentImage: (url: string) => void;
  imageUploading: boolean;
  setImageUploading: (loading: boolean) => void;
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  onEditField,
  onShowImageModal,
  currentImage,
  setCurrentImage,
  imageUploading,
  setImageUploading
}) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();

  return (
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
                   onClick={onShowImageModal}
                 />
               )}
             </div>
             <button
               onClick={onShowImageModal}
               className="absolute bottom-1 md:bottom-2 right-1 md:right-2 w-8 h-8 md:w-10 md:h-10 rounded-full shadow-lg flex items-center justify-center transition-colors"
               style={{ backgroundColor: imageUploading ? 'rgba(59, 130, 246, 0.5)' : 'var(--primary)', color: 'var(--on-primary)' }}
               disabled={imageUploading}
             >
               {imageUploading ? (
                 <Loader size={16} className="md:hidden animate-spin" />
               ) : (
                 <Camera size={16} className="md:hidden" />
               )}
               {imageUploading ? (
                 <Loader size={18} className="hidden md:block animate-spin" />
               ) : (
                 <Camera size={18} className="hidden md:block" />
               )}
             </button>
          </div>
        </div>
        
        {/* Profile Info */}
        <div className="pt-16 md:pt-20">
          <div className="flex items-center gap-2 md:gap-3 mb-2 flex-wrap">
            <h1 className="text-xl md:text-2xl font-bold" style={{ color: 'var(--on-surface)' }}>{user?.name || 'User'}</h1>
            <button
              onClick={() => onEditField('name', user?.name || '')}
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
              onClick={() => onEditField('bio', user?.bio || '')}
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
  );
};

export default ProfileHeader; 