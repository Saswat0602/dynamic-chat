"use client";
import React from "react";
import Link from "next/link";
import { MessageCircle, Sun, Moon } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function NavBar() {
  const { theme, toggleTheme } = useTheme();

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
        <span className="text-xl font-bold">Giigle</span>
      </div>

      <div className="flex items-center gap-6">


        <button
          onClick={toggleTheme}
          className="ml-4 p-2 rounded-full hover:bg-opacity-10 transition-all"
          style={{
            backgroundColor: 'var(--surface-variant)',
            color: 'var(--on-surface)'
          }}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>
    </nav>
  );
}
