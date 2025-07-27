import React from 'react';
import { X, Check } from 'lucide-react';

interface CoverTheme {
  id: string;
  name: string;
  gradient: string;
  colors: string[];
}

const coverThemes: CoverTheme[] = [
  {
    id: 'ocean',
    name: '🌊 Ocean',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    colors: ['#667eea', '#764ba2']
  },
  {
    id: 'sunset',
    name: '🌅 Sunset',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    colors: ['#f093fb', '#f5576c']
  },
  {
    id: 'galaxy',
    name: '🌌 Galaxy',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    colors: ['#4facfe', '#00f2fe']
  },
  {
    id: 'forest',
    name: '🌿 Forest',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    colors: ['#43e97b', '#38f9d7']
  },
  {
    id: 'fire',
    name: '🔥 Fire',
    gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    colors: ['#fa709a', '#fee140']
  },
  {
    id: 'blossom',
    name: '🌸 Blossom',
    gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    colors: ['#a8edea', '#fed6e3']
  },
  {
    id: 'aurora',
    name: '✨ Aurora',
    gradient: 'linear-gradient(135deg, #d299c2 0%, #fef9d7 100%)',
    colors: ['#d299c2', '#fef9d7']
  },
  {
    id: 'cosmic',
    name: '🚀 Cosmic',
    gradient: 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)',
    colors: ['#89f7fe', '#66a6ff']
  }
];

interface CoverThemeModalProps {
  isVisible: boolean;
  onClose: () => void;
  currentTheme: string;
  onThemeSelect: (theme: CoverTheme) => void;
}

const CoverThemeModal: React.FC<CoverThemeModalProps> = ({
  isVisible,
  onClose,
  currentTheme,
  onThemeSelect
}) => {
  if (!isVisible) return null;

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center z-50 p-4" 
      style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', backdropFilter: 'blur(10px)' }}
      onClick={onClose}
    >
      <div 
        className="rounded-2xl shadow-2xl w-full max-w-lg p-6 relative" 
        style={{ backgroundColor: 'var(--surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 p-2 rounded-full transition-all duration-200 hover:scale-110 hover:shadow-lg"
          style={{ backgroundColor: 'var(--surface-variant)' }}
        >
          <X size={20} style={{ color: 'var(--on-surface-variant)' }} />
        </button>
        
        <h3 className="text-xl font-semibold mb-6" style={{ color: 'var(--on-surface)' }}>
          Choose Cover Theme
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          {coverThemes.map((theme) => (
            <button
              key={theme.id}
              onClick={() => onThemeSelect(theme)}
              className={`relative group p-1 rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-xl ${currentTheme === theme.id ? 'ring-2 ring-blue-400' : ''}`}
              style={{ 
                background: theme.gradient,
                boxShadow: currentTheme === theme.id ? '0 0 20px rgba(59, 130, 246, 0.3)' : 'none',
                border: currentTheme === theme.id ? '2px solid #3b82f6' : '2px solid transparent'
              }}
            >
              <div 
                className="w-full h-20 rounded-lg relative overflow-hidden flex items-center justify-center"
                style={{ background: theme.gradient }}
              >
                <span className="text-white text-lg font-semibold drop-shadow-lg z-10 text-center w-full">
                  {theme.name}
                </span>
                {currentTheme === theme.id && (
                  <div className="absolute top-2 right-2 flex items-center justify-center z-20">
                    <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-lg">
                      <Check size={14} className="text-green-600" />
                    </div>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
        
        <div className="mt-6 text-center">
          <p className="text-xs" style={{ color: 'var(--on-surface-variant)' }}>
            Choose a theme that reflects your personality
          </p>
        </div>
      </div>
    </div>
  );
};

export { coverThemes };
export default CoverThemeModal; 