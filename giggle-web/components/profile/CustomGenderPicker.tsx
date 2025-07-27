import React, { useState, useRef, useEffect } from 'react';

interface CustomGenderPickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const genderOptions = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other' },
  { value: 'Prefer not to say', label: 'Prefer not to say' },
];

const CustomGenderPicker: React.FC<CustomGenderPickerProps> = ({
  value,
  onChange,
  placeholder = 'Select gender',
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<number>(0);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (pickerRef.current && !pickerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setHighlighted(Math.max(0, genderOptions.findIndex(opt => opt.value === value)));
    }
  }, [isOpen, value]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      setHighlighted(h => Math.min(h + 1, genderOptions.length - 1));
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      setHighlighted(h => Math.max(h - 1, 0));
      e.preventDefault();
    } else if (e.key === 'Enter') {
      handleSelect(genderOptions[highlighted].value);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      e.preventDefault();
    }
  };

  const selectedLabel = genderOptions.find(opt => opt.value === value)?.label || placeholder;

  return (
    <div className={`relative w-full ${className}`} ref={pickerRef}>
      <div
        className={`w-full border rounded-xl px-4 py-3 cursor-pointer flex items-center justify-between transition-all duration-200 focus:ring-2 ${isOpen ? 'ring-2' : ''}`}
        tabIndex={0}
        style={{
          borderColor: isOpen ? 'var(--primary)' : 'var(--border)',
          backgroundColor: 'var(--input-background)',
          color: value ? 'var(--on-surface)' : 'var(--placeholder)'
        }}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
      >
        <span>{selectedLabel}</span>
        <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: 'var(--on-surface-variant)' }}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
      {isOpen && (
        <div
          className="absolute top-full left-0 right-0 mt-2 rounded-xl shadow-lg z-50 animate-in slide-in-from-top-2 duration-200"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          {genderOptions.map((opt, idx) => (
            <button
              key={opt.value}
              className={`w-full text-left px-4 py-3 text-sm font-medium transition-all duration-150 ${
                idx === highlighted ? 'bg-[var(--selected)] text-[var(--primary)] scale-[0.98]' : 'text-[var(--on-surface)]'
              } ${opt.value === value ? 'font-semibold' : ''}`}
              style={{
                backgroundColor: idx === highlighted ? 'var(--selected)' : 'transparent',
                color: idx === highlighted ? 'var(--primary)' : 'var(--on-surface)',
                borderBottom: idx < genderOptions.length - 1 ? '1px solid var(--divider)' : 'none',
                borderRadius: idx === 0 ? '0.75rem 0.75rem 0 0' : idx === genderOptions.length - 1 ? '0 0 0.75rem 0.75rem' : '0'
              }}
              onClick={() => handleSelect(opt.value)}
              onMouseEnter={() => setHighlighted(idx)}
              onMouseLeave={() => setHighlighted(-1)}
              type="button"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomGenderPicker; 