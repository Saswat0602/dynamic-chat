import React, { useState } from 'react';
import { Camera, Edit3, Loader, Palette } from 'lucide-react';
import Image from 'next/image';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/redux/store';
import { updateUserData } from '@/redux/slices/authSlice';
import api from '@/api/api';
import ToastAlert, { AlertVariant } from '@/components/common/ToastAlert';
import CoverThemeModal, { coverThemes } from './CoverThemeModal';

interface ProfileHeaderProps {
  onEditField: (field: 'name' | 'bio', value: string) => void;
  onShowImageModal: () => void;
  currentImage: string;
  imageUploading: boolean;
}

interface CoverTheme {
  id: string;
  name: string;
  gradient: string;
  colors: string[];
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  onEditField,
  onShowImageModal,
  currentImage,
  imageUploading,
}) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();
  const [showCoverModal, setShowCoverModal] = useState(false);
  const [currentCoverTheme, setCurrentCoverTheme] = useState(user?.coverTheme || 'ocean');
  
  // Toast alert state
  const [toast, setToast] = useState<{
    isVisible: boolean;
    variant: AlertVariant;
    title: string;
    message?: string;
  }>({
    isVisible: false,
    variant: 'storm',
    title: '',
    message: ''
  });

  const showToast = (variant: AlertVariant, title: string, message?: string) => {
    setToast({ isVisible: true, variant, title, message });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, isOpen: false }));
  };

  const getCurrentGradient = () => {
    const theme = coverThemes.find(t => t.id === currentCoverTheme);
    return theme?.gradient || coverThemes[0].gradient;
  };

  const handleThemeSelect = async (theme: CoverTheme) => {
    try {
      setCurrentCoverTheme(theme.id);
      const response = await api.patch('/users/me', { coverTheme: theme.id });
      if (response.data && response.data.user) {
        dispatch(updateUserData(response.data.user));
      } else if (response.data) {
        dispatch(updateUserData(response.data));
      }
      setShowCoverModal(false);
      showToast('shield', 'Theme Updated', 'Your cover theme has been updated successfully!');
    } catch (error: unknown) {
      console.error('Error updating cover theme:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to update cover theme. Please try again.';
      showToast('storm', 'Update Failed', errorMessage);
    }
  };

  return (
    <div className="rounded-2xl shadow-lg overflow-hidden mb-6" style={{ backgroundColor: 'var(--surface)' }}>
      <div 
        className="h-32 md:h-40 relative transition-all duration-500 ease-in-out"
        style={{ background: getCurrentGradient() }}
      >
        {/* Cover Theme Button */}
        <button
          onClick={() => setShowCoverModal(true)}
          className="absolute top-4 right-4 w-8 h-8 md:w-10 md:h-10 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 hover:shadow-xl hover:brightness-110"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)', backdropFilter: 'blur(10px)' }}
        >
          <Palette size={16} className="md:hidden text-white drop-shadow-lg" />
          <Palette size={18} className="hidden md:block text-white drop-shadow-lg" />
        </button>
      </div>
      <div className="relative px-4 md:px-6 pb-6">
        {/* Profile Image */}
        <div className="absolute -top-12 md:-top-16 left-4 md:left-6">
          <div className="relative">
                         <div 
               className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 shadow-lg overflow-hidden"
               style={{ borderColor: 'var(--surface)', backgroundColor: 'var(--surface)' }}
             >
               {imageUploading ? (
                 <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: 'var(--surface-variant)' }}>
                   <Loader size={24} className="animate-spin" style={{ color: 'var(--on-surface-variant)' }} />
                 </div>
               ) : (
                 <Image
                   src={currentImage}
                   alt={user?.name || 'User'}
                   width={128}
                   height={128}
                   className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                   onClick={onShowImageModal}
                 />
               )}
             </div>
             <button
               onClick={onShowImageModal}
               className="absolute bottom-1 md:bottom-2 right-1 md:right-2 w-8 h-8 md:w-10 md:h-10 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-110 hover:shadow-xl hover:brightness-110"
               style={{ backgroundColor: imageUploading ? 'rgba(59, 130, 246, 0.5)' : 'var(--primary)', color: 'var(--on-primary)' }}
               disabled={imageUploading}
             >
               {imageUploading ? (
                 <Loader size={16} className="md:hidden animate-spin" />
               ) : (
                 <Camera size={16} className="md:hidden" />
               )}
               {imageUploading ? (
                 <Loader size={18} className="hidden md:block animate-spin" />
               ) : (
                 <Camera size={18} className="hidden md:block" />
               )}
             </button>
          </div>
        </div>
        
        {/* Profile Info */}
        <div className="pt-16 md:pt-20">
          <div className="flex items-center gap-2 md:gap-3 mb-2 flex-wrap">
            <h1 className="text-xl md:text-2xl font-bold" style={{ color: 'var(--on-surface)' }}>{user?.name || 'User'}</h1>
                         <button
               onClick={() => onEditField('name', user?.name || '')}
               className="p-1.5 md:p-2 rounded-full transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-110"
               style={{ backgroundColor: 'var(--surface-variant)' }}
             >
              <Edit3 size={14} className="md:hidden" style={{ color: 'var(--on-surface-variant)' }} />
              <Edit3 size={16} className="hidden md:block" style={{ color: 'var(--on-surface-variant)' }} />
            </button>
          </div>
          
          <div className="flex items-start gap-2 md:gap-3 mb-4">
            <p className="flex-1 text-sm md:text-base" style={{ color: 'var(--on-surface-variant)' }}>{user?.bio || 'No bio added yet'}</p>
                         <button
               onClick={() => onEditField('bio', user?.bio || '')}
               className="p-1.5 md:p-2 rounded-full transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-110 flex-shrink-0"
               style={{ backgroundColor: 'var(--surface-variant)' }}
             >
              <Edit3 size={14} className="md:hidden" style={{ color: 'var(--on-surface-variant)' }} />
              <Edit3 size={16} className="hidden md:block" style={{ color: 'var(--on-surface-variant)' }} />
            </button>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 md:w-3 md:h-3 rounded-full" style={{ backgroundColor: 'var(--success)' }}></div>
            <span className="text-xs md:text-sm" style={{ color: 'var(--on-surface-variant)' }}>Online</span>
          </div>
                 </div>
       </div>
       
       {/* Cover Theme Modal */}
       <CoverThemeModal
         isVisible={showCoverModal}
         onClose={() => setShowCoverModal(false)}
         currentTheme={currentCoverTheme}
         onThemeSelect={handleThemeSelect}
       />
       <ToastAlert
         isVisible={toast.isVisible}
         variant={toast.variant}
         title={toast.title}
         message={toast.message}
         onDismiss={hideToast}
       />
     </div>
   );
 };
 
 export default ProfileHeader; 