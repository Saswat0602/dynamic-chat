import React from 'react';

const dummyUser = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1 234 567 8901',
  avatar: 'https://ui-avatars.com/api/?name=John+Doe',
};

const ProfileView: React.FC = () => {
  return (
    <div className="flex flex-col items-center gap-6">
      <img
        src={dummyUser.avatar}
        alt={dummyUser.name}
        className="w-28 h-28 rounded-full object-cover shadow-lg border-4 border-[var(--primary)]"
      />
      <div className="text-center">
        <div className="text-2xl font-bold mb-1">{dummyUser.name}</div>
        <div className="text-base text-[var(--on-surface-variant)] mb-1">{dummyUser.email}</div>
        <div className="text-base text-[var(--on-surface-variant)]">{dummyUser.phone}</div>
      </div>
      <button
        className="mt-4 px-6 py-2 rounded-full bg-[var(--primary)] text-white font-semibold shadow hover:bg-[var(--primary-variant)] transition-colors"
        disabled
      >
        Edit Profile
      </button>
    </div>
  );
};

export default ProfileView;
