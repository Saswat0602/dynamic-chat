
import React from 'react';
import Sidebar from '@/components/common/Sidebar';
import ProfileView from '@/components/profile/ProfileView';

const ProfilePage = () => {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <ProfileView />
    </div>
  );
};

export default ProfilePage;
