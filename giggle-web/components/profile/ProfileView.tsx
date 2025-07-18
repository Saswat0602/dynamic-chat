'use client';
import React, { useState, useRef, ChangeEvent, ComponentType } from 'react';
import { Camera, X, Upload, Eye, Trash2, Edit3, Phone, Mail, MapPin, Globe, Calendar, User, ArrowLeft } from 'lucide-react';
import Image from 'next/image';

const dummyUser = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1 234 567 8901',
  avatar: 'https://ui-avatars.com/api/?name=John+Doe&background=25D366&color=fff&size=200',
  bio: 'Passionate developer. Coffee lover. Always learning.',
  location: 'San Francisco, CA',
  birthday: 'January 1, 1990',
  gender: 'Male',
  website: 'https://johndoe.com',
  status: 'Online',
  socials: [
    { label: 'Twitter', url: 'https://twitter.com/', icon: '🐦' },
    { label: 'GitHub', url: 'https://github.com/', icon: '💻' },
  ],
};

type InfoItemProps = {
  icon: ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
  link?: string;
};

const InfoItem: React.FC<InfoItemProps> = ({ icon: Icon, label, value, link }) => (
  <div className="flex items-center gap-4 py-4 px-6 border-b border-gray-100 dark:border-[var(--divider)] hover:bg-gray-50 dark:hover:bg-[var(--surface-variant)] transition-colors">
    <Icon size={20} className="text-[var(--primary)] flex-shrink-0" />
    <div className="flex-1 min-w-0">
      <div className="text-sm text-gray-500 dark:text-[var(--on-surface-variant)] mb-1">{label}</div>
      {link ? (
        <a
          href={link}
          className="text-[var(--info)] hover:underline block truncate"
          target="_blank"
          rel="noopener noreferrer"
        >
          {value}
        </a>
      ) : (
        <div className="text-[var(--on-surface)] truncate">{value}</div>
      )}
    </div>
  </div>
);

  // Helper for editable info item
  const EditableInfoItem: React.FC<InfoItemProps> = ({ icon: Icon, label, value, link }) => (
    <div className="flex items-center gap-4 py-3 px-6 border-b border-[var(--divider)] hover:bg-[var(--surface-variant)] group transition-colors relative">
      <Icon size={20} className="text-[var(--primary)] flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-xs text-[var(--on-surface-variant)] mb-0.5">{label}</div>
        {link ? (
          <a
            href={link}
            className="text-[var(--info)] hover:underline block truncate"
            target="_blank"
            rel="noopener noreferrer"
          >
            {value}
          </a>
        ) : (
          <div className="text-[var(--on-surface)] truncate">{value}</div>
        )}
      </div>
      <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-[var(--pressed)] absolute right-4 top-1/2 -translate-y-1/2">
        <Edit3 size={16} className="text-[var(--on-surface-variant)]" />
      </button>
    </div>
  );

const ProfileView = () => {
  const [showImageModal, setShowImageModal] = useState(false);
  const [showProfileViewer, setShowProfileViewer] = useState(false);
  const [currentImage, setCurrentImage] = useState<string>(dummyUser.avatar);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setCurrentImage('https://ui-avatars.com/api/?name=John+Doe&background=25D366&color=fff&size=200');
    setShowImageModal(false);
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
        <img
          src={currentImage}
          alt="Profile"
          className="w-full h-auto object-contain rounded-lg shadow-2xl"
        />
        <div className="absolute bottom-4 left-4 right-4 text-center">
          <h3 className="text-white text-xl font-semibold mb-2">{dummyUser.name}</h3>
          <p className="text-gray-300 text-sm">{dummyUser.bio}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full min-h-screen flex flex-col items-start justify-start w-full pl-8" style={{ background: 'var(--surface-variant)', color: 'var(--on-background)', minHeight: '100vh' }}>
      {/* Profile Image, Name, Status - Left-aligned */}
      <div className="flex flex-col items-start w-full pt-10 pb-4">
        <div className="relative">
          <Image
            src={currentImage}
            alt={dummyUser.name}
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
        <h2 className="text-xl font-semibold mt-3" style={{ color: 'var(--on-surface)' }}>{dummyUser.name}</h2>
        <p className="text-xs mt-1" style={{ color: 'var(--on-surface-variant)' }}>{dummyUser.bio}</p>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-2 h-2 rounded-full" style={{ background: 'var(--success)' }}></div>
          <span className="text-xs" style={{ color: 'var(--on-surface-variant)' }}>{dummyUser.status}</span>
        </div>
      </div>

      {/* Single Card for All Info */}
      <div className="w-full max-w-md bg-[var(--surface)] rounded-2xl shadow-lg border border-[var(--border)] overflow-hidden flex flex-col mt-2" style={{ minHeight: 0 }}>
        {/* Contact Information */}
        <div className="px-6 pt-5 pb-1">
          <h3 className="text-xs font-semibold text-[var(--on-surface-variant)] mb-2">Contact Information</h3>
        </div>
        <InfoItem icon={Mail} label="Email" value={dummyUser.email} />
        <InfoItem icon={Phone} label="Phone" value={dummyUser.phone} />
        {/* Personal Information */}
        <div className="px-6 pt-5 pb-1">
          <h3 className="text-xs font-semibold text-[var(--on-surface-variant)] mb-2">Personal Information</h3>
        </div>
        <EditableInfoItem icon={User} label="Gender" value={dummyUser.gender} />
        <EditableInfoItem icon={Calendar} label="Birthday" value={dummyUser.birthday} />
        <EditableInfoItem icon={MapPin} label="Location" value={dummyUser.location} />
        <EditableInfoItem icon={Globe} label="Website" value={dummyUser.website} link={dummyUser.website} />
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
    </div>
  );
};

export default ProfileView;
