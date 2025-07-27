import React, { useState } from 'react';
import { LogOut, Loader } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/api/authApi';

const LogoutButton: React.FC = () => {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
      router.push('/auth');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="rounded-2xl shadow-lg p-4 md:p-6" style={{ backgroundColor: 'var(--surface)' }}>
      <button
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 md:gap-3 p-3 md:p-4 rounded-xl transition-colors font-medium hover:opacity-80"
        style={{ 
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          color: 'var(--error)',
          border: `1px solid rgba(239, 68, 68, 0.2)`
        }}
        disabled={isLoggingOut}
      >
        {isLoggingOut ? (
          <>
            <Loader size={18} className="md:hidden animate-spin" />
            <Loader size={20} className="hidden md:block animate-spin" />
            Logging out...
          </>
        ) : (
          <>
            <LogOut size={18} className="md:hidden" />
            <LogOut size={20} className="hidden md:block" />
            Logout
          </>
        )}
      </button>
    </div>
  );
};

export default LogoutButton; 