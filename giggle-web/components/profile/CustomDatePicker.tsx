
import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

interface CustomDatePickerProps {
  selected: Date | null;
  onChange: (date: Date | null) => void;
  placeholderText?: string;
  maxDate?: Date;
  autoFocus?: boolean;
  className?: string;
}

const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  selected,
  onChange,
  placeholderText = "Select date",
  maxDate = new Date(),
  autoFocus = false,
  className = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState<Date>(selected || new Date());
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const inputRef = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (calendarRef.current && !calendarRef.current.contains(target) &&
        inputRef.current && !inputRef.current.contains(target)) {
        setIsOpen(false);
        setShowMonthDropdown(false);
        setShowYearDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDate = (date: Date | null) => {
    if (!date) return '';
    return date.toISOString().split('T')[0];
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: (Date | null)[] = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const handleDateClick = (date: Date | null) => {
    if (!date || (maxDate && date > maxDate)) return;

    onChange(date);
    setIsOpen(false);
  };

  const navigateMonth = (direction: number) => {
    const newDate = new Date(viewDate);
    newDate.setMonth(viewDate.getMonth() + direction);
    setViewDate(newDate);
  };

  const navigateYear = (direction: number) => {
    const newDate = new Date(viewDate);
    newDate.setFullYear(viewDate.getFullYear() + direction);
    setViewDate(newDate);
  };

  const handleMonthSelect = (monthIndex: number) => {
    const newDate = new Date(viewDate);
    newDate.setMonth(monthIndex);
    setViewDate(newDate);
    setShowMonthDropdown(false);
  };

  const handleYearSelect = (year: number) => {
    const newDate = new Date(viewDate);
    newDate.setFullYear(year);
    setViewDate(newDate);
    setShowYearDropdown(false);
  };

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const startYear = currentYear - 100;
    const endYear = currentYear + 10;
    const years: number[] = [];
    for (let year = endYear; year >= startYear; year--) {
      years.push(year);
    }
    return years;
  };

  const isDateDisabled = (date: Date | null) => {
    return !!(maxDate && date && date > maxDate);
  };

  const isDateSelected = (date: Date | null) => {
    if (!selected || !date) return false;
    return formatDate(selected) === formatDate(date);
  };

  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return formatDate(date) === formatDate(today);
  };

  const days = getDaysInMonth(viewDate);

  return (
    <div className={`relative w-full ${className}`}>
      {/* Input Field */}
      <div
        ref={inputRef}
        className={`w-full border rounded-xl px-4 py-3 cursor-pointer flex items-center justify-between transition-all duration-200 ${isOpen ? 'ring-2' : 'focus:ring-2'
          }`}
        onClick={() => setIsOpen(!isOpen)}
        tabIndex={0}
        style={{
          borderColor: isOpen ? 'var(--primary)' : 'var(--border)',
          backgroundColor: 'var(--input-background)',
          color: 'var(--on-surface)'
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen(!isOpen);
          }
        }}
      >
        <span style={{ color: !selected ? 'var(--placeholder)' : 'var(--on-surface)' }}>
          {selected ? formatDate(selected) : placeholderText}
        </span>
        <Calendar
          size={20}
          style={{ color: isOpen ? 'var(--primary)' : 'var(--on-surface-variant)' }}
        />
      </div>

      {/* Calendar Dropdown */}
      {isOpen && (
        <div
          ref={calendarRef}
          className="absolute top-full left-0 right-0 mt-2 rounded-2xl overflow-hidden z-50 animate-in slide-in-from-top-2 duration-200"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
            boxShadow: `0 20px 25px -5px var(--shadow), 0 10px 10px -5px var(--shadow-light)`
          }}
        >
          {/* Calendar Header */}
          <div
            className="px-4 py-5 flex items-center justify-between text-white relative"
            style={{
              background: `linear-gradient(135deg, var(--primary-gradient-1) 0%, var(--primary-gradient-2) 100%)`
            }}
          >
            <button
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
              onClick={() => navigateYear(-1)}
              type="button"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
              onClick={() => navigateMonth(-1)}
              type="button"
            >
              <ChevronLeft size={16} />
            </button>

            {/* Month and Year Selectors */}
            <div className="flex items-center space-x-2">
              {/* Month Dropdown */}
              <div className="relative">
                <button
                  className="text-lg font-semibold tracking-tight px-3 py-1 rounded-lg hover:bg-white hover:bg-opacity-20 transition-all duration-200"
                  onClick={() => {
                    setShowMonthDropdown(!showMonthDropdown);
                    setShowYearDropdown(false);
                  }}
                  type="button"
                >
                  {months[viewDate.getMonth()]}
                </button>

                {showMonthDropdown && (
                  <div
                    className="absolute top-full left-0 mt-2 rounded-lg overflow-hidden z-10 shadow-lg max-h-60 overflow-y-auto"
                    style={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border)',
                      minWidth: '120px'
                    }}
                  >
                    {months.map((month, index) => (
                      <button
                        key={month}
                        className="w-full text-left px-3 py-2 text-sm hover:scale-[0.98] transition-all duration-150"
                        style={{
                          color: index === viewDate.getMonth() ? 'var(--primary)' : 'var(--on-surface)',
                          backgroundColor: index === viewDate.getMonth() ? 'var(--selected)' : 'transparent'
                        }}
                        onClick={() => handleMonthSelect(index)}
                        onMouseEnter={(e: React.MouseEvent<HTMLElement>) => {
                          if (index !== viewDate.getMonth()) {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--pressed)';
                          }
                        }}
                        onMouseLeave={(e: React.MouseEvent<HTMLElement>) => {
                          if (index !== viewDate.getMonth()) {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                          }
                        }}
                      >
                        {month}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Year Dropdown */}
              <div className="relative">
                <button
                  className="text-lg font-semibold tracking-tight px-3 py-1 rounded-lg hover:bg-white hover:bg-opacity-20 transition-all duration-200"
                  onClick={() => {
                    setShowYearDropdown(!showYearDropdown);
                    setShowMonthDropdown(false);
                  }}
                  type="button"
                >
                  {viewDate.getFullYear()}
                </button>

                {showYearDropdown && (
                  <div
                    className="absolute top-full right-0 mt-2 rounded-lg overflow-hidden z-10 shadow-lg max-h-60 overflow-y-auto"
                    style={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border)',
                      minWidth: '100px'
                    }}
                  >
                    {generateYearOptions().map((year) => (
                      <button
                        key={year}
                        className="w-full text-left px-3 py-2 text-sm hover:scale-[0.98] transition-all duration-150"
                        style={{
                          color: year === viewDate.getFullYear() ? 'var(--primary)' : 'var(--on-surface)',
                          backgroundColor: year === viewDate.getFullYear() ? 'var(--selected)' : 'transparent'
                        }}
                        onClick={() => handleYearSelect(year)}
                        onMouseEnter={(e: React.MouseEvent<HTMLElement>) => {
                          if (year !== viewDate.getFullYear()) {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--pressed)';
                          }
                        }}
                        onMouseLeave={(e: React.MouseEvent<HTMLElement>) => {
                          if (year !== viewDate.getFullYear()) {
                            (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                          }
                        }}
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
              onClick={() => navigateMonth(1)}
              type="button"
            >
              <ChevronRight size={16} />
            </button>
            <button
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
              onClick={() => navigateYear(1)}
              type="button"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Calendar Grid */}
          <div className="p-4">
            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {weekDays.map(day => (
                <div
                  key={day}
                  className="text-center text-xs font-medium p-2 uppercase tracking-wider"
                  style={{ color: 'var(--on-surface-variant)' }}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((date, index) => {
                const disabled = date && isDateDisabled(date);
                const selected = date && isDateSelected(date);
                const today = date && isToday(date);

                return (
                  <div
                    key={index}
                    className={`aspect-square flex items-center justify-center text-sm font-medium rounded-lg cursor-pointer transition-all duration-150 ${!date ? '' :
                      disabled ? 'cursor-not-allowed opacity-50' :
                        'hover:scale-105'
                      }`}
                    style={{
                      color: !date ? 'transparent' :
                        disabled ? 'var(--on-disabled)' :
                          selected ? 'var(--on-primary)' :
                            today ? 'var(--primary)' :
                              'var(--on-surface)',
                      backgroundColor: !date ? 'transparent' :
                        selected ? 'var(--primary)' :
                          today && !selected ? 'var(--selected)' :
                            !disabled ? 'transparent' : 'transparent'
                    }}
                    onClick={() => date && !disabled && handleDateClick(date)}
                    onMouseEnter={(e: React.MouseEvent<HTMLElement>) => {
                      if (date && !disabled && !selected) {
                        (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--pressed)';
                      }
                    }}
                    onMouseLeave={(e: React.MouseEvent<HTMLElement>) => {
                      if (date && !disabled && !selected) {
                        (e.currentTarget as HTMLElement).style.backgroundColor = today ? 'var(--selected)' : 'transparent';
                      }
                    }}
                  >
                    {date ? date.getDate() : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomDatePicker;
