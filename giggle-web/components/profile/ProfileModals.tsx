import React, { useRef, ChangeEvent, useState } from 'react';
import { X, Upload, Eye, Trash2, Save, Loader } from 'lucide-react';
import Image from 'next/image';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/redux/store';
import { updateUserData } from '@/redux/slices/authSlice';
import api from '@/api/api';
import ToastAlert, { AlertVariant } from '@/components/common/ToastAlert';
import CustomGenderPicker from './CustomGenderPicker';
import CustomDatePicker from './CustomDatePicker';

const iconHover = 'transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-125';
const iconHoverRed = 'transition-all duration-300 hover:scale-110 hover:shadow-lg hover:brightness-125 hover:drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]';

type EditableField = 'name' | 'bio' | 'gender' | 'birthday' | 'location' | 'website';

interface ProfileModalsProps {
  showImageModal: boolean;
  setShowImageModal: (show: boolean) => void;
  showProfileViewer: boolean;
  setShowProfileViewer: (show: boolean) => void;
  editField: EditableField | null;
  setEditField: (field: EditableField | null) => void;
  editValue: string;
  setEditValue: (value: string) => void;
  editLoading: boolean;
  setEditLoading: (loading: boolean) => void;
  currentImage: string;
  setCurrentImage: (url: string) => void;
  imageUploading: boolean;
  setImageUploading: (loading: boolean) => void;
}

const ProfileModals: React.FC<ProfileModalsProps> = ({
  showImageModal,
  setShowImageModal,
  showProfileViewer,
  setShowProfileViewer,
  editField,
  setEditField,
  editValue,
  setEditValue,
  editLoading,
  setEditLoading,
  currentImage,
  setCurrentImage,
  imageUploading,
  setImageUploading
}) => {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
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

     // Upload profile picture
   const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
     const file = event.target.files?.[0];
     if (file) {
       setImageUploading(true);
       setShowImageModal(false); // Close modal immediately when upload starts
       try {
         const formData = new FormData();
         formData.append('file', file);
         let url = null;
         
         // Try Cloudinary first
         try {
           const cloudinaryRes = await api.post('/cloudinary/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
           if (cloudinaryRes.data && (cloudinaryRes.data.url || cloudinaryRes.data.secure_url)) {
             url = cloudinaryRes.data.url || cloudinaryRes.data.secure_url;
           }
         } catch (err) {
           console.log('Cloudinary upload failed:', err);
         }
         
         // Try ImageKit if Cloudinary failed
         if (!url) {
           try {
             const imagekitRes = await api.post('/imagekit/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
             if (imagekitRes.data && (imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl)) {
               url = imagekitRes.data.url || imagekitRes.data.filePath || imagekitRes.data.fileUrl;
             }
           } catch (err) {
             console.log('ImageKit upload failed:', err);
           }
         }
         
         if (!url) throw new Error('Failed to upload image to both services.');
         
         // Update user profile with new image URL
         const response = await api.patch('/users/me', { profilePicture: url });
         if (response.data && response.data.user) {
           dispatch(updateUserData(response.data.user));
           setCurrentImage(response.data.user.profilePicture);
         } else if (response.data) {
           dispatch(updateUserData(response.data));
           setCurrentImage(response.data.profilePicture);
         }
         
         // Reset file input
         if (fileInputRef.current) {
           fileInputRef.current.value = '';
         }
         
       } catch (e: unknown) {
         console.error('Upload error:', e);
         const errorMessage = e instanceof Error ? e.message : 'Failed to upload image. Please try again.';
         showToast('storm', 'Upload Failed', errorMessage);
       } finally {
         setImageUploading(false);
       }
     }
   };

  const handleRemovePhoto = async () => {
    setImageUploading(true);
    try {
      const defaultImage = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=25D366&color=fff&size=200`;
      const response = await api.patch('/users/me', { profilePicture: '' });
      if (response.data && response.data.user) {
        dispatch(updateUserData(response.data.user));
      } else if (response.data) {
        dispatch(updateUserData(response.data));
      }
      setCurrentImage(defaultImage);
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : 'Failed to remove photo. Please try again.';
      showToast('storm', 'Remove Failed', errorMessage);
    } finally {
      setImageUploading(false);
      setShowImageModal(false);
    }
  };

  // PATCH user profile
  const handleSaveEdit = async () => {
    if (!editField || !editValue.trim()) return;
    setEditLoading(true);
    try {
      const payload: {
        name?: string;
        bio?: string;
        gender?: string;
        birthday?: string;
        location?: string;
        website?: string;
      } = {};
      if (editField === 'name') payload.name = editValue.trim();
      if (editField === 'bio') payload.bio = editValue.trim();
      if (editField === 'gender') payload.gender = editValue.trim();
      if (editField === 'birthday') payload.birthday = editValue.trim();
      if (editField === 'location') payload.location = editValue.trim();
      if (editField === 'website') payload.website = editValue.trim();
      
      const response = await api.patch('/users/me', payload);
      if (response.data && response.data.user) {
        dispatch(updateUserData(response.data.user));
      } else if (response.data) {
        dispatch(updateUserData(response.data));
      }
      setEditField(null);
      showToast('shield', 'Profile Updated', 'Your profile has been updated successfully!');
    } catch (e: unknown) {
      console.error('Profile update error:', e);
      const errorMessage = e instanceof Error ? e.message : 'Failed to update profile. Please try again.';
      showToast('storm', 'Update Failed', errorMessage);
    } finally {
      setEditLoading(false);
    }
  };

  const ImageModal = () => (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', backdropFilter: 'blur(10px)' }}>
      <div className="rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" style={{ backgroundColor: 'var(--surface)' }}>
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="text-xl font-semibold" style={{ color: 'var(--on-surface)' }}>Profile Photo</h3>
          <button
            onClick={() => setShowImageModal(false)}
            className="p-2 rounded-full transition-colors"
            style={{ backgroundColor: 'var(--surface-variant)' }}
          >
            <X size={20} style={{ color: 'var(--on-surface-variant)' }} />
          </button>
        </div>
        <div className="p-4 space-y-1">
          <button
            onClick={() => {
              setShowProfileViewer(true);
              setShowImageModal(false);
            }}
            className="w-full flex items-center gap-4 p-4 rounded-xl transition-colors text-left hover:opacity-80"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            disabled={imageUploading}
          >
                         <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center ${iconHover}`}
                style={{ backgroundColor: 'rgba(59, 130, 246, 0.2)' }}>
               <Eye size={20} style={{ color: '#3b82f6' }} />
             </div>
            <span className="font-medium" style={{ color: 'var(--on-surface)' }}>View photo</span>
          </button>
                     <button
             onClick={() => fileInputRef.current?.click()}
             className="w-full flex items-center gap-4 p-4 rounded-xl transition-colors text-left hover:opacity-80"
             style={{ backgroundColor: 'var(--surface-variant)' }}
             disabled={imageUploading}
           >
             <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center ${iconHover}`}
                style={{ backgroundColor: 'rgba(16, 185, 129, 0.2)' }}>
               {imageUploading ? (
                 <Loader size={20} className="animate-spin" style={{ color: '#10b981' }} />
               ) : (
                 <Upload size={20} style={{ color: '#10b981' }} />
               )}
             </div>
             <span className="font-medium" style={{ color: 'var(--on-surface)' }}>
               {imageUploading ? 'Uploading...' : 'Upload photo'}
             </span>
           </button>
          <button
            onClick={handleRemovePhoto}
            className="w-full flex items-center gap-4 p-4 rounded-xl transition-colors text-left hover:opacity-80"
            style={{ backgroundColor: 'var(--surface-variant)' }}
            disabled={imageUploading}
          >
                         <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center ${iconHoverRed}`}
                style={{ backgroundColor: 'rgba(239, 68, 68, 0.2)' }}>
               <Trash2 size={20} style={{ color: '#ef4444' }} />
             </div>
            <span className="font-medium" style={{ color: 'var(--error)' }}>Remove photo</span>
          </button>
        </div>
      </div>
    </div>
  );

  const ProfileViewer = () => (
    <div 
      className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50 p-4"
      onClick={() => setShowProfileViewer(false)}
    >
      <div className="relative w-full max-w-4xl h-full max-h-[90vh] flex items-center justify-center">
        <button
          onClick={() => setShowProfileViewer(false)}
          className="absolute top-4 right-4 z-10 p-3 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors text-white"
        >
          <X size={28} />
        </button>
        <div 
          className="relative w-full h-full flex items-center justify-center"
          onClick={(e: React.MouseEvent<HTMLElement>) => e.stopPropagation()}
        >
          <Image
            src={currentImage}
            alt="Profile"
            width={800}
            height={800}
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            style={{ minWidth: '300px', minHeight: '300px' }}
          />
          <div className="absolute bottom-6 left-6 right-6 text-center bg-black bg-opacity-50 rounded-lg p-4 backdrop-blur-sm">
            <h3 className="text-white text-2xl font-semibold mb-2">{user?.name || 'User'}</h3>
            <p className="text-gray-300 text-base">{user?.bio || 'No bio added yet'}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const EditModal = () => (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', backdropFilter: 'blur(10px)' }}>
      <div className="rounded-2xl shadow-2xl w-full max-w-md p-6 relative" style={{ backgroundColor: 'var(--surface)' }}>
        <button 
          onClick={() => setEditField(null)} 
          className="absolute top-4 right-4 p-2 rounded-full transition-colors"
          style={{ backgroundColor: 'var(--surface-variant)' }}
        >
          <X size={20} style={{ color: 'var(--on-surface-variant)' }} />
        </button>
        <h3 className="text-xl font-semibold mb-6" style={{ color: 'var(--on-surface)' }}>
          Edit {editField === 'name' ? 'Name' : editField === 'bio' ? 'Bio' : editField === 'gender' ? 'Gender' : editField === 'birthday' ? 'Birthday' : editField === 'location' ? 'Location' : editField === 'website' ? 'Website' : ''}
        </h3>
        <div className="mb-6">
          {editField === 'bio' ? (
            <textarea
              className="w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              style={{ 
                borderColor: 'var(--border)', 
                backgroundColor: 'var(--input-background)', 
                color: 'var(--on-surface)'
              }}
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              placeholder="Tell others about yourself..."
              maxLength={139}
              rows={4}
              autoFocus
            />
          ) : editField === 'gender' ? (
            <CustomGenderPicker
              value={editValue}
              onChange={val => setEditValue(val)}
              placeholder="Select gender"
              className="w-full"
            />
          ) : editField === 'birthday' ? (
            <CustomDatePicker
              selected={editValue ? new Date(editValue) : null}
              onChange={date => setEditValue(date ? date.toISOString() : '')}
              placeholderText="Select birthday"
              maxDate={new Date()}
              autoFocus
              className="w-full"
            />
          ) : editField === 'location' || editField === 'website' || editField === 'name' ? (
            <input
              className="w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--input-background)', color: 'var(--on-surface)' }}
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              placeholder={`Enter ${editField}`}
              autoFocus
            />
          ) : null}
          {editField === 'bio' && (
            <div className="flex justify-between items-center mt-2">
              <span className="text-sm" style={{ color: 'var(--on-surface-variant)' }}>Maximum 139 characters</span>
              <span className="text-sm" style={{ color: 'var(--on-surface-variant)' }}>{editValue.length}/139</span>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3">
          <button 
            onClick={() => setEditField(null)} 
            className="px-6 py-2.5 rounded-xl font-medium transition-colors"
            style={{ backgroundColor: 'var(--surface-variant)', color: 'var(--on-surface-variant)' }}
            disabled={editLoading}
          >
            Cancel
          </button>
          <button 
            onClick={handleSaveEdit} 
            className="px-6 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
            disabled={editLoading || !editValue.trim()}
          >
            {editLoading ? (
              <>
                <Loader size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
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
      {editField && <EditModal />}

      {/* Custom Alert */}
      <ToastAlert
        isVisible={toast.isVisible}
        variant={toast.variant}
        title={toast.title}
        message={toast.message}
        onDismiss={hideToast}
      />
    </>
  );
};

export default ProfileModals; 