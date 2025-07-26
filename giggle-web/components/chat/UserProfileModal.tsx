import React, { useState, useEffect } from 'react';
// import Image from 'next/image';
import { X, Phone, Video, BellOff, UserX } from 'lucide-react';
import { formatLastSeen, getUserInitials } from '@/utils/chatHelper';
import type { UserSummary } from '@/types/chatDashboardTypes';
import { useGlobalContext } from '@/context/GlobalContext';

interface UserProfileModalProps {
  isVisible: boolean;
  onClose: () => void;
  user?: UserSummary;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({ isVisible, onClose, user }) => {
  const [selectedTab, setSelectedTab] = useState('Media');
  const [isAnimating, setIsAnimating] = useState(false);
  const { chatStatuses } = useGlobalContext();

  useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      // Debug user data
      console.log('UserProfileModal - User data:', user);
      console.log('UserProfileModal - Is online:', user?.isOnline);
      console.log('UserProfileModal - Last seen:', user?.lastSeen);
    }
  }, [isVisible, user]);

  const handleClose = () => {
    setIsAnimating(false);
    onClose();
  };

  const handleCall = () => {
    alert(`Calling ${user?.name}...`);
  };

  const handleVideoCall = () => {
    alert(`Video calling ${user?.name}...`);
  };

  const handleMute = () => {
    alert(`Notifications muted for ${user?.name}`);
  };

  const handleBlock = () => {
    if (confirm(`Are you sure you want to block ${user?.name}?`)) {
      console.log('Blocked');
    }
  };

  const tabs = ['Media', 'Links', 'Docs'];

  const renderTabContent = () => {
    switch (selectedTab) {
      case 'Media':
        return (
          <div className="flex-1 flex items-center justify-center min-h-[220px] h-full w-full">
            <div className="rounded-xl bg-[var(--surface-variant)] p-8 flex flex-col items-center shadow-md border border-[var(--divider)]">
              <span className="text-5xl mb-3">📷</span>
              <span className="text-lg font-medium" style={{ color: 'var(--on-surface-variant)' }}>
                No media found
              </span>
            </div>
          </div>
        );
      case 'Links':
        return (
          <div className="flex-1 flex items-center justify-center min-h-[220px] h-full w-full">
            <div className="rounded-xl bg-[var(--surface-variant)] p-8 flex flex-col items-center shadow-md border border-[var(--divider)]">
              <span className="text-5xl mb-3">🔗</span>
              <span className="text-lg font-medium" style={{ color: 'var(--on-surface-variant)' }}>
                No links shared yet
              </span>
            </div>
          </div>
        );
      case 'Docs':
        return (
          <div className="flex-1 flex items-center justify-center min-h-[220px] h-full w-full">
            <div className="rounded-xl bg-[var(--surface-variant)] p-8 flex flex-col items-center shadow-md border border-[var(--divider)]">
              <span className="text-5xl mb-3">📄</span>
              <span className="text-lg font-medium" style={{ color: 'var(--on-surface-variant)' }}>
                No documents shared yet
              </span>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const getOnlineStatus = (user?: UserSummary) => {
    if (!user) return '';
    const realTimeStatus = chatStatuses?.[String(user.id)];
    if (realTimeStatus?.isOnline) return 'Online';
    if (realTimeStatus?.lastSeen) return formatLastSeen(realTimeStatus.lastSeen);
    if (user.lastSeen) return formatLastSeen(user.lastSeen);
    return 'Last seen recently';
  };

  if (!isVisible) return null;

  // Responsive modal width and height
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  const modalClass = isMobile
    ? 'w-full h-full max-w-full max-h-full rounded-none'
    : 'w-full max-w-2xl max-h-[90vh] rounded-2xl';
  const modalStyle = isMobile
    ? { height: '100vh', display: 'flex', flexDirection: 'column' as const }
    : { maxHeight: '90vh', display: 'flex', flexDirection: 'column' as const, height: undefined };

  // Responsive tab content max height - commented out as not used
  // const tabContentMaxHeight =
  //   typeof window !== 'undefined' && window.innerWidth <= 768
  //     ? 'calc(100vh - 420px)'
  //     : '350px';

  return (
    <div 
      className={`fixed inset-0 z-50 flex items-center justify-center transition-all duration-300 ${
        isAnimating ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
      onClick={handleClose}
    >
      <div 
        className={`glass-card overflow-hidden transition-all duration-300 transform ${modalClass} ${
          isAnimating ? 'translate-y-0 scale-100' : 'translate-y-full scale-95'
        } flex flex-col`}
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: 'var(--surface)', ...modalStyle }}
      >
        {/* Header with profile image or gradient */}
        <div 
          className="relative h-[22rem] flex flex-col items-center justify-center"
          style={user?.profilePicture
            ? {
                backgroundImage: `url(${user.profilePicture})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                width: '100%',
                height: '50rem',
                position: 'relative',
              }
            : {
                background: 'linear-gradient(135deg, var(--primary), var(--primary-variant))',
                width: '100%',
                height: '50rem',
                position: 'relative',
              }
          }
        >
          {/* Top actions */}
          <div className="flex justify-between items-center p-6 absolute top-0 left-0 w-full z-10">
            <button
              onClick={handleClose}
              className="w-12 h-12 rounded-full glass flex items-center justify-center hover:bg-white/20 transition-colors"
            >
              <X size={22} color="white" />
            </button>
            <div className="flex gap-3">
              <button
                onClick={handleCall}
                className="w-12 h-12 rounded-full glass flex items-center justify-center hover:bg-white/20 transition-colors"
              >
                <Phone size={20} color="white" />
              </button>
              <button
                onClick={handleVideoCall}
                className="w-12 h-12 rounded-full glass flex items-center justify-center hover:bg-white/20 transition-colors"
              >
                <Video size={20} color="white" />
              </button>
            </div>
          </div>
          {/* Overlay: initials if no image */}
          {!user?.profilePicture && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white px-6 z-10">
              <div className="text-5xl font-bold mb-4 opacity-80 select-none">
                {getUserInitials(user?.name || 'User')}
              </div>
            </div>
          )}
        </div>
        {/* Scrollable content below header */}
        <div className="flex-1 overflow-y-auto flex flex-col hide-scrollbar">
          {/* Name and status below header */}
          <div className="flex flex-col items-center justify-center py-6" style={{ background: 'var(--surface)' }}>
            <h2 className="text-2xl font-bold text-center mb-2" style={{ color: 'var(--on-surface)' }}>{user?.name || 'Unknown User'}</h2>
            <p className="text-base text-center" style={{ color: 'var(--on-surface-variant)' }}>
              {getOnlineStatus(user)}
            </p>
          </div>
          {/* User info section */}
          <div className="p-6 space-y-6" style={{ borderBottom: '1px solid var(--divider)' }}>
            {user?.bio && (
              <div>
                <h3 className="text-sm font-medium mb-3" style={{ color: 'var(--on-surface-variant)' }}>About</h3>
                <p className="text-base" style={{ color: 'var(--on-surface)' }}>{user.bio}</p>
              </div>
            )}
            {user?.phoneNumber && (
              <div className="flex items-center gap-4">
                <Phone size={18} style={{ color: 'var(--on-surface-variant)' }} />
                <span className="text-base" style={{ color: 'var(--on-surface)' }}>{user.phoneNumber}</span>
              </div>
            )}
            {user?.username && (
              <div className="flex items-center gap-4">
                <span className="text-xl font-semibold">@</span>
                <span className="text-base" style={{ color: 'var(--on-surface)' }}>{user.username}</span>
              </div>
            )}
          </div>
          {/* Action buttons */}
          <div className="p-6 grid grid-cols-2 gap-4" style={{ borderBottom: '1px solid var(--divider)' }}>
            <button
              onClick={handleMute}
              className="flex items-center justify-center gap-3 py-4 px-6 rounded-xl transition-colors hover:opacity-80"
              style={{ backgroundColor: 'var(--surface-variant)', color: 'var(--on-surface)' }}
            >
              <BellOff size={18} />
              <span className="text-base font-medium">Mute</span>
            </button>
            <button
              onClick={handleBlock}
              className="flex items-center justify-center gap-3 py-4 px-6 rounded-xl transition-colors hover:opacity-80"
              style={{ backgroundColor: 'var(--error)', color: 'var(--on-error)' }}
            >
              <UserX size={18} />
              <span className="text-base font-medium">Block</span>
            </button>
          </div>
          {/* Tabs */}
          <div className="flex" style={{ borderBottom: '1px solid var(--divider)' }}>
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`flex-1 py-4 text-base font-medium transition-colors ${
                  selectedTab === tab ? 'border-b-2' : ''
                }`}
                style={{
                  color: selectedTab === tab ? 'var(--primary)' : 'var(--on-surface-variant)',
                  borderBottomColor: selectedTab === tab ? 'var(--primary)' : 'transparent'
                }}
              >
                {tab}
              </button>
            ))}
          </div>
          {/* Tab content */}
          <div className="flex-1 overflow-y-auto">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfileModal;