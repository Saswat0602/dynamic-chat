"use client";
import React, { useContext } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { ThemeContext } from "../../context/ThemeContext";

export default function NavBar() {
  const { theme, toggleTheme } = useContext(ThemeContext);

  return (
    <nav
      className="w-full flex items-center justify-between px-6 py-4 shadow sticky top-0 z-50 bg-[var(--surface)]"
      style={{ color: 'var(--on-surface)' }}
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
        <Link href="#features" className="hover:opacity-80 transition-opacity">
          Features
        </Link>
        <Link href="#testimonials" className="hover:opacity-80 transition-opacity">
          Testimonials
        </Link>
        <Link href="#pricing" className="hover:opacity-80 transition-opacity">
          Pricing
        </Link>
        <button
          onClick={toggleTheme}
          className="ml-4 p-2 rounded-full hover:bg-opacity-10 transition-all"
          style={{ backgroundColor: 'var(--on-surface)10' }}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? "🌙" : "☀️"}
        </button>
      </div>
    </nav>
  );
}
