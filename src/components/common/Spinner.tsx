import React from 'react';
import { cn } from '../../lib/utils';
import { useTheme } from '../../contexts/ThemeContext';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'default' | 'pulse' | 'bounce' | 'medical';
  color?: 'blue' | 'white' | 'gray' | 'green' | 'purple';
  className?: string;
}

const Spinner: React.FC<SpinnerProps> = ({ 
  size = 'md', 
  variant = 'default',
  color = 'blue', 
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',  
    lg: 'h-8 w-8',
    xl: 'h-12 w-12'
  };

  const colorClasses = {
    blue: 'text-blue-600',
    white: 'text-white',
    gray: 'text-gray-600',
    green: 'text-green-600',
    purple: 'text-purple-600'
  };

  if (variant === 'pulse') {
    return (
      <div className={cn('flex space-x-1', className)}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              'rounded-full bg-current animate-pulse',
              size === 'sm' ? 'h-2 w-2' : size === 'md' ? 'h-3 w-3' : 'h-4 w-4',
              colorClasses[color]
            )}
            style={{
              animationDelay: `${i * 0.2}s`,
              animationDuration: '1.4s'
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'bounce') {
    return (
      <div className={cn('flex space-x-1', className)}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={cn(
              'rounded-full bg-current animate-bounce',
              size === 'sm' ? 'h-2 w-2' : size === 'md' ? 'h-3 w-3' : 'h-4 w-4',
              colorClasses[color]
            )}
            style={{
              animationDelay: `${i * 0.1}s`
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'medical') {
    return (
      <div className={cn('relative', sizeClasses[size], className)}>
        <div className={cn(
          'absolute inset-0 rounded-full border-4 border-current opacity-20',
          colorClasses[color]
        )} />
        <div className={cn(
          'absolute inset-0 rounded-full border-4 border-transparent border-t-current animate-spin',
          colorClasses[color]
        )} />
        <div className={cn(
          'absolute inset-2 rounded-full border-2 border-transparent border-r-current animate-spin',
          colorClasses[color]
        )} style={{ animationDirection: 'reverse', animationDuration: '0.75s' }} />
      </div>
    );
  }

  return (
    <div className={cn('animate-spin', sizeClasses[size], colorClasses[color], className)}>
      <svg className="w-full h-full" fill="none" viewBox="0 0 24 24">
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    </div>
  );
};

// Loading overlay component with modern design
export const LoadingOverlay: React.FC<{ message?: string; variant?: 'default' | 'medical' }> = ({ 
  message = 'Loading...', 
  variant = 'medical'
}) => {
  const { actualTheme } = useTheme();
  
  return (
    <div className={`fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 ${
      actualTheme === 'dark' ? 'bg-gray-900/80' : 'bg-white/80'
    }`}>
      <div className={`rounded-2xl shadow-2xl p-8 text-center max-w-sm mx-4 ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <div className="flex justify-center mb-6">
          <Spinner size="xl" variant={variant} color="blue" />
        </div>
        <h3 className={`text-lg font-semibold mb-2 ${
          actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
        }`}>MedHub+</h3>
        <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>{message}</p>
        <div className={`mt-4 text-xs ${
          actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-400'
        }`}>आरोग्यम् धनसंपदा</div>
      </div>
    </div>
  );
};

// Inline spinner with text
export const InlineSpinner: React.FC<{ 
  text?: string; 
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'medical' | 'pulse';
}> = ({ 
  text = 'Loading...', 
  size = 'md',
  variant = 'default'
}) => {
  const { actualTheme } = useTheme();
  
  return (
    <div className="flex items-center space-x-3">
      <Spinner size={size} variant={variant} />
      <span className={`animate-pulse ${
        actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
      }`}>{text}</span>
    </div>
  );
};

// Button spinner (for loading buttons)
export const ButtonSpinner: React.FC<{ variant?: 'default' | 'pulse' }> = ({ variant = 'default' }) => (
  <Spinner size="sm" color="white" variant={variant} className="mr-2" />
);

// Page loading component
export const PageLoader: React.FC = () => {
  const { actualTheme } = useTheme();
  
  return (
    <div className={`fixed inset-0 flex items-center justify-center z-50 ${
      actualTheme === 'dark'
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900'
        : 'bg-gradient-to-br from-blue-50 via-white to-purple-50'
    }`}>
      <div className="text-center px-4">
        <div className="mb-8">
          <div className="text-4xl font-bold text-blue-600">
            MedHub+
          </div>
          <div className={`text-sm mt-2 ${
            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
          }`}>आरोग्यम् धनसंपदा</div>
        </div>
        <div className="flex justify-center mb-6">
          <Spinner size="xl" variant="medical" color="blue" />
        </div>
        <p className={actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}>
          Initializing your healthcare platform...
        </p>
        <div className={`mt-4 text-xs ${
          actualTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'
        }`}>
          Please wait while we set up your secure connection...
        </div>
      </div>
    </div>
  );
};

export default Spinner;
