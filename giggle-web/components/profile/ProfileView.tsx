import React from 'react';

const dummyUser = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1 234 567 8901',
  avatar: 'https://ui-avatars.com/api/?name=John+Doe',
  bio: 'Passionate developer. Coffee lover. Always learning.',
  location: 'San Francisco, CA',
  birthday: '1990-01-01',
  gender: 'Male',
  website: 'https://johndoe.com',
  status: 'Online',
  socials: [
    { label: 'Twitter', url: 'https://twitter.com/', icon: '🐦' },
    { label: 'GitHub', url: 'https://github.com/', icon: '💻' },
  ],
};

const ProfileView: React.FC = () => {
  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <img
        src={dummyUser.avatar}
        alt={dummyUser.name}
        className="w-28 h-28 rounded-full object-cover shadow-lg border-4 border-[var(--primary)]"
      />
      <div className="text-center w-full">
        <div className="text-2xl font-bold mb-1">{dummyUser.name}</div>
        <div className="text-base text-[var(--on-surface-variant)] italic mb-2">{dummyUser.bio}</div>
        <div className="flex flex-col md:flex-row gap-8 justify-center mt-4 w-full">
          {/* Personal Info */}
          <div className="flex-1 bg-[var(--surface-variant)] rounded-xl p-4 shadow">
            <div className="font-semibold mb-2 text-[var(--primary)]">Personal Info</div>
            <div className="mb-1"><span className="font-medium">Status:</span> {dummyUser.status}</div>
            <div className="mb-1"><span className="font-medium">Gender:</span> {dummyUser.gender}</div>
            <div className="mb-1"><span className="font-medium">Birthday:</span> {dummyUser.birthday}</div>
            <div className="mb-1"><span className="font-medium">Location:</span> {dummyUser.location}</div>
            <div className="mb-1"><span className="font-medium">Website:</span> <a href={dummyUser.website} className="text-[var(--primary)] hover:underline" target="_blank" rel="noopener noreferrer">{dummyUser.website}</a></div>
          </div>
          {/* Contact Info */}
          <div className="flex-1 bg-[var(--surface-variant)] rounded-xl p-4 shadow">
            <div className="font-semibold mb-2 text-[var(--primary)]">Contact Info</div>
            <div className="mb-1"><span className="font-medium">Email:</span> {dummyUser.email}</div>
            <div className="mb-1"><span className="font-medium">Phone:</span> {dummyUser.phone}</div>
            <div className="flex gap-2 mt-2">
              {dummyUser.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--surface)] hover:bg-[var(--primary)] hover:text-white transition-colors shadow text-sm"
                >
                  <span>{s.icon}</span>
                  <span>{s.label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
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
