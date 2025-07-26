import React from 'react';

interface DateHeaderProps {
  text: string;
}

const DateHeader: React.FC<DateHeaderProps> = ({ text }) => {
  return (
    <div className="flex justify-center items-center my-4">
      <div 
        className="px-3 py-1.5 rounded-lg shadow-sm"
        style={{
          backgroundColor: 'var(--surface-variant)',
          border: '1px solid var(--divider)'
        }}
      >
        <span 
          className="text-xs font-medium"
          style={{ 
            color: 'var(--on-surface-variant)',
            fontSize: '12px'
          }}
        >
          {text}
        </span>
      </div>
    </div>
  );
};

export default DateHeader; 