import React from 'react';
import { useUI } from '@/hooks/useUI';

interface DateHeaderProps {
  text: string;
}

const DateHeader: React.FC<DateHeaderProps> = ({ text }) => {
  const { isMobile } = useUI();

  return (
    <div className={`flex justify-center items-center ${isMobile ? 'my-2' : 'my-4'}`}>
      <div 
        className={`${isMobile ? 'px-2 py-1' : 'px-3 py-1.5'} rounded-lg shadow-sm`}
        style={{
          backgroundColor: 'var(--surface-variant)',
          border: '1px solid var(--divider)'
        }}
      >
        <span 
          className={`${isMobile ? 'text-[10px]' : 'text-xs'} font-medium`}
          style={{ 
            color: 'var(--on-surface-variant)'
          }}
        >
          {text}
        </span>
      </div>
    </div>
  );
};

export default DateHeader; 