// Theme Color Utility System for MedSched Plus
// Centralized theme color management for all components

export interface ThemeColors {
  // Background colors
  primary: string;
  secondary: string;
  card: string;
  muted: string;
  
  // Text colors  
  foreground: string;
  muted_foreground: string;
  
  // Border colors
  border: string;
  input: string;
  
  // Status colors (consistent across themes)
  success: string;
  warning: string;
  error: string;
  info: string;
}

export const lightThemeColors: ThemeColors = {
  primary: 'bg-white',
  secondary: 'bg-gray-50',
  card: 'bg-white',
  muted: 'bg-gray-100',
  
  foreground: 'text-gray-900',
  muted_foreground: 'text-gray-600',
  
  border: 'border-gray-200',
  input: 'border-gray-300',
  
  success: 'text-green-600 bg-green-100',
  warning: 'text-yellow-600 bg-yellow-100', 
  error: 'text-red-600 bg-red-100',
  info: 'text-blue-600 bg-blue-100'
};

export const darkThemeColors: ThemeColors = {
  primary: 'bg-gray-800',
  secondary: 'bg-gray-900',
  card: 'bg-gray-800',
  muted: 'bg-gray-700',
  
  foreground: 'text-white',
  muted_foreground: 'text-gray-300',
  
  border: 'border-gray-700',
  input: 'border-gray-600',
  
  success: 'text-green-400 bg-green-900/50',
  warning: 'text-yellow-400 bg-yellow-900/50',
  error: 'text-red-400 bg-red-900/50', 
  info: 'text-blue-400 bg-blue-900/50'
};

export const getThemeColors = (theme: 'light' | 'dark'): ThemeColors => {
  return theme === 'dark' ? darkThemeColors : lightThemeColors;
};

// Gradient utilities for special cards
export const getGradientBackground = (theme: 'light' | 'dark', color: 'purple' | 'green' | 'blue' | 'yellow') => {
  const gradients = {
    light: {
      purple: 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200',
      green: 'bg-gradient-to-r from-green-50 to-blue-50 border-green-200', 
      blue: 'bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200',
      yellow: 'bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200'
    },
    dark: {
      purple: 'bg-gradient-to-r from-purple-900/50 to-pink-900/50 border-purple-700',
      green: 'bg-gradient-to-r from-green-900/50 to-blue-900/50 border-green-700',
      blue: 'bg-gradient-to-r from-blue-900/50 to-blue-800/50 border-blue-700', 
      yellow: 'bg-gradient-to-r from-yellow-900/50 to-yellow-800/50 border-yellow-700'
    }
  };
  
  return gradients[theme][color];
};

// Status color utilities
export const getStatusColor = (theme: 'light' | 'dark', status: string) => {
  const statusColors = {
    light: {
      'completed': 'text-green-600 bg-green-100',
      'pending': 'text-yellow-600 bg-yellow-100',
      'cancelled': 'text-red-600 bg-red-100',
      'scheduled': 'text-blue-600 bg-blue-100',
      'in_progress': 'text-purple-600 bg-purple-100'
    },
    dark: {
      'completed': 'text-green-400 bg-green-900/50',
      'pending': 'text-yellow-400 bg-yellow-900/50',
      'cancelled': 'text-red-400 bg-red-900/50',
      'scheduled': 'text-blue-400 bg-blue-900/50',
      'in_progress': 'text-purple-400 bg-purple-900/50'
    }
  };
  
  return statusColors[theme][status as keyof typeof statusColors[typeof theme]] || 
         statusColors[theme]['pending'];
};

// Hook for easy usage
export const useThemeColors = (theme: 'light' | 'dark') => {
  const colors = getThemeColors(theme);
  const gradient = (color: 'purple' | 'green' | 'blue' | 'yellow') => 
    getGradientBackground(theme, color);
  const status = (status: string) => getStatusColor(theme, status);
  
  return { colors, gradient, status };
};