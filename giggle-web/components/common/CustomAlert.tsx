import React from 'react';
import { X, AlertCircle, CheckCircle, AlertTriangle, Info } from 'lucide-react';

export type AlertType = 'error' | 'warning' | 'success' | 'info';

interface CustomAlertProps {
  type: AlertType;
  title: string;
  message?: string;
  isOpen: boolean;
  onClose: () => void;
  duration?: number; // Auto-close duration in milliseconds
}

const CustomAlert: React.FC<CustomAlertProps> = ({
  type,
  title,
  message,
  isOpen,
  onClose,
  duration = 5000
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

  const getAlertStyles = () => {
    switch (type) {
      case 'error':
        return {
          container: 'border-red-200 bg-red-50',
          icon: 'text-red-600',
          title: 'text-red-800',
          message: 'text-red-700',
          closeButton: 'text-red-400 hover:text-red-600 hover:bg-red-100'
        };
      case 'warning':
        return {
          container: 'border-yellow-200 bg-yellow-50',
          icon: 'text-yellow-600',
          title: 'text-yellow-800',
          message: 'text-yellow-700',
          closeButton: 'text-yellow-400 hover:text-yellow-600 hover:bg-yellow-100'
        };
      case 'success':
        return {
          container: 'border-green-200 bg-green-50',
          icon: 'text-green-600',
          title: 'text-green-800',
          message: 'text-green-700',
          closeButton: 'text-green-400 hover:text-green-600 hover:bg-green-100'
        };
      case 'info':
        return {
          container: 'border-blue-200 bg-blue-50',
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

  const styles = getAlertStyles();

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[9999] p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Alert Container */}
      <div className={`relative w-full max-w-md rounded-2xl border p-6 shadow-2xl animate-in slide-in-from-bottom-4 duration-300 ${styles.container}`}>
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-4 right-4 p-2 rounded-full transition-all duration-200 ${styles.closeButton}`}
        >
          <X size={16} />
        </button>

        {/* Content */}
        <div className="flex items-start gap-4 pr-8">
          {/* Icon */}
          <div className={`flex-shrink-0 ${styles.icon}`}>
            {getIcon()}
          </div>

          {/* Text Content */}
          <div className="flex-1 min-w-0">
            <h3 className={`text-lg font-semibold mb-1 ${styles.title}`}>
              {title}
            </h3>
            {message && (
              <p className={`text-sm leading-relaxed ${styles.message}`}>
                {message}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomAlert; 