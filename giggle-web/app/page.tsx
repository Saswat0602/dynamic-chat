'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MessageCircle, Users, Shield, Smartphone, Zap, Globe, ArrowRight } from 'lucide-react';
import NavBar from '../components/common/NavBar';
import { useTheme } from '../context/ThemeContext';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';

export default function GiigleLandingPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  // Helper to check for refreshToken cookie
  const hasRefreshToken = () => {
    if (typeof document === 'undefined') return false;
    return document.cookie.split(';').some((c) => c.trim().startsWith('refreshToken='));
  };

  const features = [
    {
      icon: MessageCircle,
      title: "Real-time Messaging",
      description: "Lightning-fast messaging with instant delivery and read receipts"
    },
    {
      icon: Users,
      title: "Group Chats",
      description: "Create unlimited groups and channels for seamless collaboration"
    },
    {
      icon: Shield,
      title: "End-to-End Encryption",
      description: "Your conversations are protected with military-grade encryption"
    },
    {
      icon: Smartphone,
      title: "Cross-Platform",
      description: "Works seamlessly across all your devices and platforms"
    },
    {
      icon: Zap,
      title: "Lightning Fast",
      description: "Optimized for speed with minimal data usage"
    },
    {
      icon: Globe,
      title: "Global Reach",
      description: "Connect with anyone, anywhere in the world"
    }
  ];

  const handleLoginClick = () => {
    if (isAuthenticated || hasRefreshToken()) {
      router.push('/chat');
    } else {
      router.push('/auth');
    }
  };

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: "var(--background)",
        color: "var(--on-background)"
      }}
    >
      <NavBar />

      {/* Hero Section */}
      <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r transition-all duration-300"
              style={{
                backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))"
              }}
            >
              Connect. Chat. Collaborate.
            </h1>
            <p
              className="text-xl sm:text-2xl mb-8 max-w-3xl mx-auto opacity-80 transition-colors duration-300"
              style={{ color: "var(--on-surface-variant)" }}
            >
              Experience the future of messaging with Giigle - where conversations come alive with security, speed, and style.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                onClick={handleLoginClick}
                className="px-8 py-4 rounded-full font-semibold text-lg transition-all duration-300 hover:shadow-2xl transform hover:-translate-y-1 flex items-center gap-2"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--on-primary)",
                  boxShadow: `0 8px 25px ${theme === 'dark' ? 'rgba(100, 181, 246, 0.3)' : 'rgba(90, 200, 250, 0.3)'}`
                }}
              >
                Start Chatting Now
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                className="px-8 py-4 rounded-full font-semibold text-lg transition-all duration-300 border-2 hover:bg-opacity-10"
                style={{
                  borderColor: "var(--primary)",
                  color: "var(--primary)",
                  backgroundColor: 'transparent'
                }}
              >
                Watch Demo
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="py-16 px-4 sm:px-6 lg:px-8 transition-colors duration-300"
        style={{ backgroundColor: "var(--surface-variant)" }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2
              className="text-3xl sm:text-4xl font-bold mb-4 transition-colors duration-300"
              style={{ color: "var(--on-surface)" }}
            >
              Why Choose Giigle?
            </h2>
            <p
              className="text-xl opacity-80 max-w-2xl mx-auto transition-colors duration-300"
              style={{ color: "var(--on-surface-variant)" }}
            >
              Packed with features that make communication effortless and secure
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="p-6 rounded-2xl transition-all duration-300 cursor-pointer hover:shadow-xl hover:-translate-y-2"
                style={{
                  backgroundColor: "var(--card)",
                  border: `1px solid var(--border)`,
                  boxShadow: "var(--shadow)"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = `0 20px 40px var(--shadow)`;
                  e.currentTarget.style.borderColor = "var(--primary)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = "var(--shadow)";
                  e.currentTarget.style.borderColor = "var(--border)";
                }}
              >
                <div
                  className="w-12 h-12 rounded-xl mb-4 flex items-center justify-center transition-colors duration-300"
                  style={{
                    backgroundColor: theme === 'dark' ? 'rgba(100, 181, 246, 0.2)' : 'rgba(90, 200, 250, 0.2)'
                  }}
                >
                  <feature.icon className="w-6 h-6" style={{ color: "var(--primary)" }} />
                </div>
                <h3
                  className="text-xl font-semibold mb-2 transition-colors duration-300"
                  style={{ color: "var(--on-surface)" }}
                >
                  {feature.title}
                </h3>
                <p
                  className="opacity-80 transition-colors duration-300"
                  style={{ color: "var(--on-surface-variant)" }}
                >
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="py-12 px-4 sm:px-6 lg:px-8 border-t transition-colors duration-300"
        style={{
          backgroundColor: "var(--surface-variant)",
          borderColor: "var(--border)"
        }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, var(--primary), var(--secondary))`
                  }}
                >
                  <MessageCircle className="w-5 h-5 text-white" />
                </div>
                <span
                  className="text-xl font-bold transition-colors duration-300"
                  style={{ color: "var(--on-surface)" }}
                >
                  Giigle
                </span>
              </div>
              <p
                className="opacity-80 transition-colors duration-300"
                style={{ color: "var(--on-surface-variant)" }}
              >
                The future of messaging is here.
              </p>
            </div>

            <div>
              <h4
                className="font-semibold mb-4 transition-colors duration-300"
                style={{ color: "var(--on-surface)" }}
              >
                Product
              </h4>
              <ul className="space-y-2">
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Features
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Security
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4
                className="font-semibold mb-4 transition-colors duration-300"
                style={{ color: "var(--on-surface)" }}
              >
                Company
              </h4>
              <ul className="space-y-2">
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    About
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Careers
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4
                className="font-semibold mb-4 transition-colors duration-300"
                style={{ color: "var(--on-surface)" }}
              >
                Support
              </h4>
              <ul className="space-y-2">
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Community
                  </Link>
                </li>
                <li>
                  <Link
                    href="#"
                    className="opacity-80 hover:opacity-100 transition-opacity duration-300"
                    style={{ color: "var(--on-surface-variant)" }}
                  >
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div
            className="mt-12 pt-8 border-t text-center transition-colors duration-300"
            style={{ borderColor: "var(--border)" }}
          >
            <p
              className="opacity-80 transition-colors duration-300"
              style={{ color: "var(--on-surface-variant)" }}
            >
              © 2025 Giigle. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
