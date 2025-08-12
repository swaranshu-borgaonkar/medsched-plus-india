import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { Card, CardContent } from './Card';
import { InlineSpinner } from '../common/Spinner';

interface LoadingCardProps {
  title?: string;
  description?: string;
  className?: string;
}

const LoadingCard: React.FC<LoadingCardProps> = ({
  title = 'Loading...',
  description,
  className = ''
}) => {
  const { actualTheme } = useTheme();

  return (
    <Card className={`${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'} ${className}`}>
      <CardContent className="p-6 text-center">
        <div className="animate-pulse">
          <div className={`w-16 h-16 mx-auto mb-4 rounded-lg ${
            actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
          }`} />
          <div className={`h-4 w-24 mx-auto mb-2 rounded ${
            actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
          }`} />
          {description && (
            <div className={`h-3 w-32 mx-auto rounded ${
              actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
            }`} />
          )}
        </div>
        <div className="mt-4">
          <InlineSpinner text={title} />
        </div>
      </CardContent>
    </Card>
  );
};

export default LoadingCard;