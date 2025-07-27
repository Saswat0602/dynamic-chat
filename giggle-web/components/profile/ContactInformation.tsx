import React from 'react';
import { Mail, Phone } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';

const iconHover = 'transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-125';

const ContactInformation: React.FC = () => {
  const user = useSelector((state: RootState) => state.auth.user);

  return (
    <div className="rounded-2xl shadow-lg p-4 md:p-6 mb-4 md:mb-6" style={{ backgroundColor: 'var(--surface)' }}>
      <h2 className="text-base md:text-lg font-semibold mb-3 md:mb-4" style={{ color: 'var(--on-surface)' }}>Contact Information</h2>
      <div className="space-y-3 md:space-y-4">
        <div className="flex items-center gap-3 md:gap-4">
          <div 
            className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center ${iconHover}`}
            style={{ backgroundColor: 'rgba(59, 130, 246, 0.2)' }}
          >
            <Mail size={16} className="md:hidden" style={{ color: '#3b82f6' }} />
            <Mail size={18} className="hidden md:block" style={{ color: '#3b82f6' }} />
          </div>
          <div>
            <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Email</p>
            <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.email || 'Not provided'}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 md:gap-4">
          <div 
            className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center ${iconHover}`}
            style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)' }}
          >
            <Phone size={16} className="md:hidden" style={{ color: '#10b981' }} />
            <Phone size={18} className="hidden md:block" style={{ color: '#10b981' }} />
          </div>
          <div>
            <p className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Phone</p>
            <p className="text-sm md:text-base font-medium" style={{ color: 'var(--on-surface)' }}>{user?.phoneNumber || 'Not provided'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactInformation; 