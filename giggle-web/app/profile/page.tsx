
import React from 'react';
import Sidebar from '@/components/sidebar/Sidebar';
import ProfileView from '@/components/profile/ProfileView';

const ProfilePage = () => {
  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar />
      <main className="flex flex-1 items-center justify-center">
        <section className="w-full max-w-xl p-8 bg-[var(--surface)] rounded-2xl shadow-lg mt-12">
          <ProfileView />
        </section>
      </main>
    </div>
  );
};

export default ProfilePage;
