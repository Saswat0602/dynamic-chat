
import React from 'react';
import Sidebar from '@/components/common/Sidebar';
import ProfileView from '@/components/profile/ProfileView';

const ProfilePage = () => {
  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />
      <main className="flex-1 flex items-start justify-start p-0 md:p-8">
        <ProfileView />
      </main>
    </div>
  );
};

export default ProfilePage;
