import React, { useState } from 'react';
import { X, Phone, Video, BellOff, Camera } from 'lucide-react';
import { formatLastSeen } from '@/utils/chatHelper';
import type { UserSummary } from '@/types/chatDashboardTypes';
import { useGlobalContext } from '@/context/GlobalContext';

interface MobileProfileModalProps {
  isVisible: boolean;
  onClose: () => void;
  user?: UserSummary;
}

const MobileProfileModal: React.FC<MobileProfileModalProps> = ({ isVisible, onClose, user }) => {
  const [selectedTab, setSelectedTab] = useState('Media');
  const { chatStatuses } = useGlobalContext();

  if (!isVisible) return null;

  const getOnlineStatus = (user?: UserSummary) => {
    if (!user) return '';
    const realTimeStatus = chatStatuses?.[String(user.id)];
    if (realTimeStatus?.isOnline) return 'Online';
    if (realTimeStatus?.lastSeen) return formatLastSeen(realTimeStatus.lastSeen);
    if (user.lastSeen) return formatLastSeen(user.lastSeen);
    return 'Last seen recently';
  };

  const renderTabContent = () => {
    const commonEmptyStyle = "flex-1 flex items-center justify-center px-6 py-12";
    const cardStyle = "bg-[var(--surface)] rounded-2xl p-8 flex flex-col items-center shadow-sm border border-[var(--divider)] max-w-xs mx-auto";

    switch (selectedTab) {
      case 'Media':
        return (
          <div className={commonEmptyStyle}>
            <div className={cardStyle}>
              <div className="w-16 h-16 rounded-full bg-[var(--primary)] bg-opacity-10 flex items-center justify-center mb-4">
                <Camera size={28} style={{ color: 'var(--primary)' }} />
              </div>
              <span className="text-lg font-medium text-center" style={{ color: 'var(--on-surface)' }}>
                No media shared
              </span>
              <span className="text-sm text-center mt-2" style={{ color: 'var(--on-surface-variant)' }}>
                Photos and videos will appear here
              </span>
            </div>
          </div>
        );
      case 'Links':
        return (
          <div className={commonEmptyStyle}>
            <div className={cardStyle}>
              <div className="w-16 h-16 rounded-full bg-[var(--primary)] bg-opacity-10 flex items-center justify-center mb-4">
                <span className="text-2xl">🔗</span>
              </div>
              <span className="text-lg font-medium text-center" style={{ color: 'var(--on-surface)' }}>
                No links shared
              </span>
              <span className="text-sm text-center mt-2" style={{ color: 'var(--on-surface-variant)' }}>
                Links will appear here
              </span>
            </div>
          </div>
        );
      case 'Docs':
        return (
          <div className={commonEmptyStyle}>
            <div className={cardStyle}>
              <div className="w-16 h-16 rounded-full bg-[var(--primary)] bg-opacity-10 flex items-center justify-center mb-4">
                <span className="text-2xl">📄</span>
              </div>
              <span className="text-lg font-medium text-center" style={{ color: 'var(--on-surface)' }}>
                No documents shared
              </span>
              <span className="text-sm text-center mt-2" style={{ color: 'var(--on-surface-variant)' }}>
                Documents will appear here
              </span>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-[var(--background)] animate-slide-in"
      style={{
        height: '100vh',
        maxHeight: '100vh',
        overflow: 'hidden'
      }}
    >
      {/* Header with Profile Image Background */}
      <div
        className="relative flex flex-col items-center justify-end pb-6 bg-gradient-to-b from-[var(--primary)] to-[var(--primary-variant)]"
        style={{
          height: '280px',
          background: user?.profilePicture
            ? `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.6)), url(${user.profilePicture})`
            : `linear-gradient(135deg, var(--primary), var(--primary-variant))`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        {/* Close Button */}
        <button
          className="absolute left-4 top-12 w-10 h-10 rounded-full flex items-center justify-center bg-black bg-opacity-20 backdrop-blur-sm"
          onClick={onClose}
          aria-label="Close profile"
        >
          <X size={20} color="white" />
        </button>

        {/* User Info */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white mb-2">
            {user?.name || 'Unknown User'}
          </h1>
          <p className="text-white text-opacity-90 text-base">
            {getOnlineStatus(user)}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-around py-6 bg-[var(--surface)] border-b border-[var(--divider)]">
        <button
          className="flex flex-col items-center gap-2"
          onClick={() => alert(`Calling ${user?.name}`)}
        >
          <div className="w-14 h-14 rounded-full bg-[var(--primary)] flex items-center justify-center shadow-lg">
            <Phone size={24} color="white" />
          </div>
          <span className="text-sm font-medium" style={{ color: 'var(--on-surface)' }}>Audio</span>
        </button>

        <button
          className="flex flex-col items-center gap-2"
          onClick={() => alert(`Video calling ${user?.name}`)}
        >
          <div className="w-14 h-14 rounded-full bg-[var(--primary)] flex items-center justify-center shadow-lg">
            <Video size={24} color="white" />
          </div>
          <span className="text-sm font-medium" style={{ color: 'var(--on-surface)' }}>Video</span>
        </button>

        <button
          className="flex flex-col items-center gap-2"
          onClick={() => alert('Notifications muted')}
        >
          <div className="w-14 h-14 rounded-full bg-[var(--primary)] flex items-center justify-center shadow-lg">
            <BellOff size={24} color="white" />
          </div>
          <span className="text-sm font-medium" style={{ color: 'var(--on-surface)' }}>Mute</span>
        </button>
      </div>

      {/* User Details */}
      <div className="bg-[var(--surface)] px-6 py-4 border-b border-[var(--divider)]">
        <div className="space-y-4">
          {/* About */}
          <div>
            <p className="text-xs font-medium uppercase tracking-wide mb-1"
              style={{ color: 'var(--on-surface-variant)' }}>About</p>
            <p className="text-base" style={{ color: 'var(--on-surface)' }}>
              {user?.bio || 'Hey there! I am using Giggle.'}
            </p>
          </div>

          {/* Phone */}
          {user?.phoneNumber && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide mb-1"
                style={{ color: 'var(--on-surface-variant)' }}>Phone</p>
              <p className="text-base" style={{ color: 'var(--on-surface)' }}>
                {user.phoneNumber}
              </p>
            </div>
          )}

          {/* Username */}
          {user?.username && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide mb-1"
                style={{ color: 'var(--on-surface-variant)' }}>Username</p>
              <p className="text-base" style={{ color: 'var(--on-surface)' }}>
                {user.username}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-[var(--surface)] border-b border-[var(--divider)]">
        <div className="flex">
          {['Media', 'Links', 'Docs'].map(tab => (
            <button
              key={tab}
              className={`flex-1 py-4 text-base font-medium transition-all relative ${selectedTab === tab ? 'text-[var(--primary)]' : 'text-[var(--on-surface-variant)]'
                }`}
              onClick={() => setSelectedTab(tab)}
            >
              {tab}
              {selectedTab === tab && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--primary)]"
                />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 bg-[var(--background)] overflow-hidden">
        {renderTabContent()}
      </div>

      {/* Block Button */}
      <div className="bg-[var(--surface)] p-4 border-t border-[var(--divider)]">
        <button
          className="w-full py-4 rounded-xl bg-[var(--error)] hover:bg-opacity-90 active:bg-opacity-80 text-white font-medium flex items-center justify-center gap-3 shadow-lg transition-all duration-200"
          onClick={() => alert(`Blocked ${user?.name}`)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
          </svg>
          Block {user?.name || 'User'}
        </button>
      </div>
    </div>
  );
};

export default MobileProfileModal;
