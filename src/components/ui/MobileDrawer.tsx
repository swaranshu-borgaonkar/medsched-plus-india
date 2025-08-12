import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  position?: 'left' | 'right' | 'bottom';
  size?: 'sm' | 'md' | 'lg' | 'full';
}

const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  children,
  title,
  position = 'left',
  size = 'md'
}) => {
  const { actualTheme } = useTheme();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const getSizeClasses = () => {
    if (position === 'bottom') {
      switch (size) {
        case 'sm': return 'h-1/3';
        case 'md': return 'h-1/2';
        case 'lg': return 'h-2/3';
        case 'full': return 'h-full';
        default: return 'h-1/2';
      }
    } else {
      switch (size) {
        case 'sm': return 'w-64';
        case 'md': return 'w-80';
        case 'lg': return 'w-96';
        case 'full': return 'w-full';
        default: return 'w-80';
      }
    }
  };

  const getPositionClasses = () => {
    switch (position) {
      case 'right':
        return 'right-0 top-0 h-full';
      case 'bottom':
        return 'bottom-0 left-0 w-full';
      case 'left':
      default:
        return 'left-0 top-0 h-full';
    }
  };

  const getTransformClasses = () => {
    if (!isOpen) {
      switch (position) {
        case 'right':
          return 'translate-x-full';
        case 'bottom':
          return 'translate-y-full';
        case 'left':
        default:
          return '-translate-x-full';
      }
    }
    return 'translate-x-0 translate-y-0';
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed z-50 ${getPositionClasses()} ${getSizeClasses()} ${
          actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        } shadow-xl transform transition-transform duration-300 ease-in-out ${getTransformClasses()}`}
      >
        {/* Header */}
        {title && (
          <div className={`flex items-center justify-between p-4 border-b ${
            actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          }`}>
            <h2 className={`text-lg font-semibold ${
              actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
            }`}>
              {title}
            </h2>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                actualTheme === 'dark'
                  ? 'hover:bg-gray-700 text-gray-400 hover:text-gray-200'
                  : 'hover:bg-gray-100 text-gray-500 hover:text-gray-700'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Content */}
        <div className={`flex-1 overflow-y-auto ${position === 'bottom' ? 'max-h-full' : ''}`}>
          {children}
        </div>
      </div>
    </>,
    document.body
  );
};

export default MobileDrawer;