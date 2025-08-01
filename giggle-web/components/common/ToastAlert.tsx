import React, { useState, useEffect } from 'react';
import { X, Zap, Shield, AlertOctagon, Lightbulb } from 'lucide-react';

export type AlertVariant = 'spark' | 'shield' | 'storm' | 'glow';

interface UniqueToastProps {
  variant: AlertVariant;
  title: string;
  message?: string;
  isVisible: boolean;
  onDismiss: () => void;
  autoClose?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center';
}

const ToastAlert: React.FC<UniqueToastProps> = ({
  variant,
  title,
  message,
  isVisible,
  onDismiss,
  autoClose = 5000,
  position = 'top-right'
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [timeLeft, setTimeLeft] = useState(autoClose);

  useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      setTimeLeft(autoClose);
    }
  }, [isVisible, autoClose]);

  useEffect(() => {
    if (isVisible && autoClose > 0) {
      const interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 100) {
            onDismiss();
            return 0;
          }
          return prev - 100;
        });
      }, 100);

      return () => clearInterval(interval);
    }
  }, [isVisible, autoClose, onDismiss]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(onDismiss, 300);
  };

  if (!isVisible) return null;

  const getVariantConfig = () => {
    switch (variant) {
      case 'spark':
        return {
          icon: <Zap className="w-5 h-5" />,
          gradient: 'from-amber-400 via-orange-500 to-red-500',
          bgGradient: 'from-amber-50 via-orange-50 to-red-50',
          borderColor: 'border-amber-200',
          iconBg: 'bg-gradient-to-br from-amber-400 to-red-500',
          textPrimary: 'text-amber-900',
          textSecondary: 'text-amber-700',
          glow: 'shadow-amber-200',
          particle: 'bg-amber-400'
        };
      case 'shield':
        return {
          icon: <Shield className="w-5 h-5" />,
          gradient: 'from-emerald-400 via-teal-500 to-cyan-500',
          bgGradient: 'from-emerald-50 via-teal-50 to-cyan-50',
          borderColor: 'border-emerald-200',
          iconBg: 'bg-gradient-to-br from-emerald-400 to-cyan-500',
          textPrimary: 'text-emerald-900',
          textSecondary: 'text-emerald-700',
          glow: 'shadow-emerald-200',
          particle: 'bg-emerald-400'
        };
      case 'storm':
        return {
          icon: <AlertOctagon className="w-5 h-5" />,
          gradient: 'from-rose-400 via-pink-500 to-purple-500',
          bgGradient: 'from-rose-50 via-pink-50 to-purple-50',
          borderColor: 'border-rose-200',
          iconBg: 'bg-gradient-to-br from-rose-400 to-purple-500',
          textPrimary: 'text-rose-900',
          textSecondary: 'text-rose-700',
          glow: 'shadow-rose-200',
          particle: 'bg-rose-400'
        };
      case 'glow':
        return {
          icon: <Lightbulb className="w-5 h-5" />,
          gradient: 'from-blue-400 via-indigo-500 to-purple-500',
          bgGradient: 'from-blue-50 via-indigo-50 to-purple-50',
          borderColor: 'border-blue-200',
          iconBg: 'bg-gradient-to-br from-blue-400 to-purple-500',
          textPrimary: 'text-blue-900',
          textSecondary: 'text-blue-700',
          glow: 'shadow-blue-200',
          particle: 'bg-blue-400'
        };
    }
  };

  const getPositionClasses = () => {
    switch (position) {
      case 'top-right':
        return 'top-6 right-6';
      case 'top-left':
        return 'top-6 left-6';
      case 'bottom-right':
        return 'bottom-6 right-6';
      case 'bottom-left':
        return 'bottom-6 left-6';
      case 'top-center':
        return 'top-6 left-1/2 transform -translate-x-1/2';
      default:
        return 'top-6 right-6';
    }
  };

  const config = getVariantConfig();
  const progressPercentage = (timeLeft / autoClose) * 100;

  return (
    <>
      <div
        className={`fixed ${getPositionClasses()} z-[9999] w-80 transition-all duration-500 ease-out ${isAnimating
          ? 'opacity-100 scale-100 translate-y-0'
          : 'opacity-0 scale-95 -translate-y-4'
          }`}
      >
        {/* Floating particles */}
        <div className="absolute -inset-2 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className={`absolute w-1 h-1 ${config.particle} rounded-full opacity-60`}
              style={{
                left: `${20 + i * 15}%`,
                top: `${10 + (i % 2) * 80}%`,
                animation: `float${i} 3s ease-in-out infinite`,
                animationDelay: `${i * 0.5}s`
              }}
            />
          ))}
        </div>

        {/* Main card */}
        <div className={`
          relative overflow-hidden rounded-2xl border-2 ${config.borderColor}
          bg-gradient-to-br ${config.bgGradient}
          backdrop-blur-sm shadow-2xl ${config.glow}
          transform transition-all duration-300 hover:scale-105
        `}>
          {/* Animated border glow */}
          <div className={`absolute inset-0 bg-gradient-to-r ${config.gradient} opacity-20 animate-pulse`} />

          {/* Content container */}
          <div className="relative p-5">
            {/* Close button */}
            <button
              onClick={handleClose}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-all duration-200 hover:scale-110 group"
            >
              <X className="w-4 h-4 text-gray-600 group-hover:text-gray-800" />
            </button>

            {/* Header with icon */}
            <div className="flex items-start gap-4 mb-3">
              <div className={`
                flex-shrink-0 w-10 h-10 rounded-xl ${config.iconBg}
                flex items-center justify-center text-white shadow-lg
                transform transition-transform duration-300 hover:rotate-12
              `}>
                {config.icon}
              </div>

              <div className="flex-1 pt-1">
                <h3 className={`font-bold text-lg ${config.textPrimary} leading-tight`}>
                  {title}
                </h3>
                {message && (
                  <p className={`text-sm ${config.textSecondary} mt-2 leading-relaxed`}>
                    {message}
                  </p>
                )}
              </div>
            </div>

            {/* Progress indicator */}
            <div className="mt-4 h-2 bg-white/30 rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${config.gradient} rounded-full transition-all duration-100 ease-linear relative`}
                style={{ width: `${progressPercentage}%` }}
              >
                <div className="absolute inset-0 bg-white/30 animate-pulse" />
              </div>
            </div>
          </div>

          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-20 h-20 opacity-10">
            <div className={`w-full h-full bg-gradient-to-br ${config.gradient} rounded-full blur-xl`} />
          </div>
          <div className="absolute bottom-0 left-0 w-16 h-16 opacity-10">
            <div className={`w-full h-full bg-gradient-to-tr ${config.gradient} rounded-full blur-xl`} />
          </div>
        </div>
      </div>

      {/* Keyframes for floating particles */}
      <style jsx>{`
        @keyframes float0 {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.6; }
          50% { transform: translateY(-10px) rotate(180deg); opacity: 1; }
        }
        @keyframes float1 {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.4; }
          50% { transform: translateY(-15px) rotate(90deg); opacity: 0.8; }
        }
        @keyframes float2 {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.5; }
          50% { transform: translateY(-8px) rotate(270deg); opacity: 0.9; }
        }
        @keyframes float3 {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.3; }
          50% { transform: translateY(-12px) rotate(45deg); opacity: 0.7; }
        }
        @keyframes float4 {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.6; }
          50% { transform: translateY(-18px) rotate(315deg); opacity: 1; }
        }
        @keyframes float5 {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.4; }
          50% { transform: translateY(-6px) rotate(135deg); opacity: 0.8; }
        }
      `}</style>
    </>
  );
};

export default ToastAlert;
