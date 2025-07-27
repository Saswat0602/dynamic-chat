'use client';
import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import ProfileHeader from './ProfileHeader';
import ContactInformation from './ContactInformation';
import PersonalInformation from './PersonalInformation';
import LogoutButton from './LogoutButton';
import ProfileModals from './ProfileModals';

const ProfileView = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showProfileViewer, setShowProfileViewer] = useState(false);
  const [currentImage, setCurrentImage] = useState<string>(user?.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=25D366&color=fff&size=200`);
  const [editField, setEditField] = useState<'name' | 'bio' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  const handleEditField = (field: 'name' | 'bio', value: string) => {
    setEditField(field);
    setEditValue(value);
  };

  return (
    <div 
      className="min-h-screen w-full p-4"
      style={{ background: 'var(--background)' }}
    >
      <div className="max-w-2xl mx-auto w-full">
        <ProfileHeader
          onEditField={handleEditField}
          onShowImageModal={() => setShowImageModal(true)}
          currentImage={currentImage}
          setCurrentImage={setCurrentImage}
          imageUploading={imageUploading}
          setImageUploading={setImageUploading}
        />

        <ContactInformation />

        <PersonalInformation />

        <LogoutButton />

        <ProfileModals
          showImageModal={showImageModal}
          setShowImageModal={setShowImageModal}
          showProfileViewer={showProfileViewer}
          setShowProfileViewer={setShowProfileViewer}
          editField={editField}
          setEditField={setEditField}
          editValue={editValue}
          setEditValue={setEditValue}
          editLoading={editLoading}
          setEditLoading={setEditLoading}
          currentImage={currentImage}
          setCurrentImage={setCurrentImage}
          imageUploading={imageUploading}
          setImageUploading={setImageUploading}
        />
      </div>
    </div>
  );
};

export default ProfileView;
