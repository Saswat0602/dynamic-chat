import React from 'react';

interface TypingIndicatorProps {
  isVisible: boolean;
  className?: string;
}

const TypingIndicator: React.FC<TypingIndicatorProps> = ({ isVisible, className = '' }) => {
  if (!isVisible) return null;

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="flex items-center gap-1">
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
        <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
      </div>
      <span className="text-xs font-semibold" style={{ color: 'var(--primary)' }}>typing...</span>
    </div>
  );
};

export default TypingIndicator;
