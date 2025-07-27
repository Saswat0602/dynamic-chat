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
        className="w-full flex items-center justify-center gap-2 md:gap-3 p-3 md:p-4 rounded-xl transition-all font-medium hover:scale-105 hover:shadow-lg hover:brightness-110 hover:ring-2 hover:ring-red-400"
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
            <LogOut size={18} className="md:hidden transition-all duration-300 hover:scale-125 hover:drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]" />
            <LogOut size={20} className="hidden md:block transition-all duration-300 hover:scale-125 hover:drop-shadow-[0_0_8px_rgba(239,68,68,0.7)]" />
            Logout
          </>
        )}
      </button>
    </div>
  );
};

export default LogoutButton; 