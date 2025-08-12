import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  actualTheme: 'light' | 'dark';
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('medhub-theme');
    return (saved as Theme) || 'system';
  });

  const [actualTheme, setActualTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const root = document.documentElement;
    
    let effectiveTheme: 'light' | 'dark';
    
    if (theme === 'system') {
      effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
      effectiveTheme = theme;
    }
    
    setActualTheme(effectiveTheme);
    
    // Apply theme classes to both html and body for maximum compatibility
    root.classList.remove('light', 'dark');
    root.classList.add(effectiveTheme);
    
    document.body.classList.remove('light', 'dark');
    document.body.classList.add(effectiveTheme);
    
    // Update the data attribute for CSS selectors
    root.setAttribute('data-theme', effectiveTheme);
    
    // Apply background styles immediately
    if (effectiveTheme === 'dark') {
      root.style.colorScheme = 'dark';
      document.body.style.backgroundColor = '#0f172a';
      document.body.style.color = '#f1f5f9';
    } else {
      root.style.colorScheme = 'light';  
      document.body.style.backgroundColor = '#ffffff';
      document.body.style.color = '#1f2937';
    }
    
    // Save preference
    localStorage.setItem('medhub-theme', theme);
    console.log('🎨 Theme applied:', effectiveTheme);
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => {
        const newTheme = mediaQuery.matches ? 'dark' : 'light';
        setActualTheme(newTheme);
        
        // Apply theme immediately when system preference changes
        const root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(newTheme);
        document.body.classList.remove('light', 'dark');
        document.body.classList.add(newTheme);
        root.setAttribute('data-theme', newTheme);
        
        if (newTheme === 'dark') {
          root.style.colorScheme = 'dark';
          document.body.style.backgroundColor = '#0f172a';
          document.body.style.color = '#f1f5f9';
        } else {
          root.style.colorScheme = 'light';
          document.body.style.backgroundColor = '#ffffff';
          document.body.style.color = '#1f2937';
        }
        
        console.log('🎨 System theme changed to:', newTheme);
      };
      
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [theme]);

  const handleSetTheme = (newTheme: Theme) => {
    setTheme(newTheme);
  };

  const toggleTheme = () => {
    if (theme === 'light') {
      setTheme('dark');
    } else if (theme === 'dark') {
      setTheme('system');
    } else {
      setTheme('light');
    }
  };

  const value: ThemeContextType = {
    theme,
    actualTheme,
    setTheme: handleSetTheme,
    toggleTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};