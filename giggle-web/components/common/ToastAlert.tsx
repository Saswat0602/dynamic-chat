import React from 'react';
import { X, AlertCircle, CheckCircle, AlertTriangle, Info } from 'lucide-react';

export type ToastType = 'error' | 'warning' | 'success' | 'info';

interface ToastAlertProps {
  type: ToastType;
  title: string;
  message?: string;
  isOpen: boolean;
  onClose: () => void;
  duration?: number; // Auto-close duration in milliseconds
}

const ToastAlert: React.FC<ToastAlertProps> = ({
  type,
  title,
  message,
  isOpen,
  onClose,
  duration = 4000
}) => {
  React.useEffect(() => {
    if (isOpen && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  const getToastStyles = () => {
    switch (type) {
      case 'error':
        return {
          container: 'border-red-200 bg-red-50 shadow-red-100',
          icon: 'text-red-600',
          title: 'text-red-800',
          message: 'text-red-700',
          closeButton: 'text-red-400 hover:text-red-600 hover:bg-red-100'
        };
      case 'warning':
        return {
          container: 'border-yellow-200 bg-yellow-50 shadow-yellow-100',
          icon: 'text-yellow-600',
          title: 'text-yellow-800',
          message: 'text-yellow-700',
          closeButton: 'text-yellow-400 hover:text-yellow-600 hover:bg-yellow-100'
        };
      case 'success':
        return {
          container: 'border-green-200 bg-green-50 shadow-green-100',
          icon: 'text-green-600',
          title: 'text-green-800',
          message: 'text-green-700',
          closeButton: 'text-green-400 hover:text-green-600 hover:bg-green-100'
        };
      case 'info':
        return {
          container: 'border-blue-200 bg-blue-50 shadow-blue-100',
          icon: 'text-blue-600',
          title: 'text-blue-800',
          message: 'text-blue-700',
          closeButton: 'text-blue-400 hover:text-blue-600 hover:bg-blue-100'
        };
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'error':
        return <AlertCircle size={20} />;
      case 'warning':
        return <AlertTriangle size={20} />;
      case 'success':
        return <CheckCircle size={20} />;
      case 'info':
        return <Info size={20} />;
    }
  };

  const styles = getToastStyles();

  return (
    <div className="fixed top-4 right-4 z-[9999] max-w-sm w-full">
      <div 
        className={`border rounded-xl p-4 shadow-lg transform transition-all duration-300 ease-out ${
          isOpen 
            ? 'translate-x-0 opacity-100 scale-100' 
            : 'translate-x-full opacity-0 scale-95'
        } ${styles.container}`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-2 right-2 p-1 rounded-full transition-all duration-200 ${styles.closeButton}`}
        >
          <X size={14} />
        </button>

        {/* Content */}
        <div className="flex items-start gap-3 pr-6">
          {/* Icon */}
          <div className={`flex-shrink-0 ${styles.icon}`}>
            {getIcon()}
          </div>

          {/* Text Content */}
          <div className="flex-1 min-w-0">
            <h3 className={`text-sm font-semibold mb-1 ${styles.title}`}>
              {title}
            </h3>
            {message && (
              <p className={`text-xs leading-relaxed ${styles.message}`}>
                {message}
              </p>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-200 rounded-b-xl overflow-hidden">
          <div 
            className={`h-full transition-all duration-300 ease-linear ${
              type === 'error' ? 'bg-red-500' :
              type === 'warning' ? 'bg-yellow-500' :
              type === 'success' ? 'bg-green-500' :
              'bg-blue-500'
            }`}
            style={{ 
              width: '100%',
              animation: `shrink ${duration}ms linear forwards`
            }}
          />
        </div>
      </div>

      <style jsx>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
};

export default ToastAlert; 