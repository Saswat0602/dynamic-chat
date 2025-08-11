"use client";
import React from "react";
import { MessageCircle, Sun, Moon, User, Wifi, WifiOff } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";
import { getUserInitials } from "@/utils/chatHelper";
import { useSocket } from "@/context/SocketContext";
import Image from "next/image";

export default function NavBar() {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const { isConnected } = useSocket();

  return (
    <nav
      className="w-full flex items-center justify-between px-6 py-4 shadow sticky top-0 z-50 transition-colors duration-300"
      style={{
        backgroundColor: 'var(--surface)',
        color: 'var(--on-surface)',
        borderBottom: '1px solid var(--border)'
      }}
    >
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, var(--primary), var(--secondary))`,
          }}
        >
          <MessageCircle className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-bold">Giggle</span>
      </div>
      <div className="flex items-center gap-3">
        {/* Socket Connection Status */}
        <div 
          className="p-2 rounded-full transition-all"
          style={{
            backgroundColor: 'var(--surface-variant)',
            color: 'var(--on-surface)'
          }}
          title={isConnected ? 'Socket Connected' : 'Socket Disconnected'}
        >
          {isConnected ? (
            <Wifi className="w-4 h-4 text-green-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-500" />
          )}
        </div>

        <button
          onClick={toggleTheme}
          className="p-3 rounded-full hover:bg-opacity-10 transition-all"
          style={{
            backgroundColor: 'var(--surface-variant)',
            color: 'var(--on-surface)'
          }}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
        </button>
        
        {/* Profile Button */}
        <button
          onClick={() => router.push('/profile')}
          className=" rounded-full hover:bg-opacity-10 transition-all"
          style={{
            backgroundColor: 'var(--surface-variant)',
            color: 'var(--on-surface)'
          }}
          aria-label="Go to profile"
        >
          {currentUser?.profilePicture ? (
            <Image
              src={currentUser.profilePicture}
              alt="Profile"
              width={96}
              height={96}
              className="w-12 h-12 rounded-full object-cover"
            />
          ) : (
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-sm font-semibold"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--on-primary)'
              }}>
              {currentUser?.name ? getUserInitials(currentUser.name) : <User className="w-4 h-4" />}
            </div>
          )}
        </button>
      </div>
    </nav>
  );
}
