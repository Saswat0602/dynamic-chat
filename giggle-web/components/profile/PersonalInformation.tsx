import React from 'react';
import { User, Calendar, MapPin, Globe, Edit3 } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';

const iconHover = 'transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-125';

interface PersonalInformationProps {
  onEditField: (field: 'gender' | 'birthday' | 'location' | 'website', value: string) => void;
}

const PersonalInformation: React.FC<PersonalInformationProps> = ({ onEditField }) => {
  const user = useSelector((state: RootState) => state.auth.user);

  return (
    <div className="rounded-2xl shadow-lg p-4 md:p-6 mb-4 md:mb-6" style={{ backgroundColor: 'var(--surface)' }}>
      <h2 className="text-base md:text-lg font-semibold mb-3 md:mb-4" style={{ color: 'var(--on-surface)' }}>Personal Information</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        <div className="flex items-center gap-3 md:gap-4">
          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center ${iconHover}`} style={{ backgroundColor: 'rgba(220, 38, 38, 0.2)' }}>
            <User size={16} className="md:hidden" style={{ color: '#dc2626' }} />
            <User size={18} className="hidden md:block" style={{ color: '#dc2626' }} />
          </div>
          <div className="flex-1">
            <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Gender</p>
            <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.gender || 'Not specified'}</p>
          </div>
          <button
            onClick={() => onEditField('gender', user?.gender || '')}
            className="p-1.5 md:p-2 rounded-full transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-110"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            aria-label="Edit gender"
          >
            <Edit3 size={16} style={{ color: 'var(--on-surface-variant)' }} />
          </button>
        </div>
        <div className="flex items-center gap-3 md:gap-4">
          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center ${iconHover}`} style={{ backgroundColor: 'rgba(245, 158, 11, 0.2)' }}>
            <Calendar size={16} className="md:hidden" style={{ color: '#f59e0b' }} />
            <Calendar size={18} className="hidden md:block" style={{ color: '#f59e0b' }} />
          </div>
          <div className="flex-1">
            <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Birthday</p>
            <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.birthday ? new Date(user.birthday).toLocaleDateString() : 'Not specified'}</p>
          </div>
          <button
            onClick={() => onEditField('birthday', user?.birthday || '')}
            className="p-1.5 md:p-2 rounded-full transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-110"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            aria-label="Edit birthday"
          >
            <Edit3 size={16} style={{ color: 'var(--on-surface-variant)' }} />
          </button>
        </div>
        <div className="flex items-center gap-3 md:gap-4">
          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center ${iconHover}`} style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)' }}>
            <MapPin size={16} className="md:hidden" style={{ color: '#ef4444' }} />
            <MapPin size={18} className="hidden md:block" style={{ color: '#ef4444' }} />
          </div>
          <div className="flex-1">
            <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Location</p>
            <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.location || 'Not specified'}</p>
          </div>
          <button
            onClick={() => onEditField('location', user?.location || '')}
            className="p-1.5 md:p-2 rounded-full transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-110"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            aria-label="Edit location"
          >
            <Edit3 size={16} style={{ color: 'var(--on-surface-variant)' }} />
          </button>
        </div>
        <div className="flex items-center gap-3 md:gap-4">
          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center ${iconHover}`} style={{ backgroundColor: 'rgba(59, 130, 246, 0.2)' }}>
            <Globe size={16} className="md:hidden" style={{ color: '#3b82f6' }} />
            <Globe size={18} className="hidden md:block" style={{ color: '#3b82f6' }} />
          </div>
          <div className="flex-1">
            <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Website</p>
            <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.website || 'Not specified'}</p>
          </div>
          <button
            onClick={() => onEditField('website', user?.website || '')}
            className="p-1.5 md:p-2 rounded-full transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-110"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            aria-label="Edit website"
          >
            <Edit3 size={16} style={{ color: 'var(--on-surface-variant)' }} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PersonalInformation; 