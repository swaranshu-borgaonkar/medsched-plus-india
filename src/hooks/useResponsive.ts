import { useState, useEffect } from 'react';

export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface ResponsiveConfig {
  xs: number; // 0px
  sm: number; // 640px
  md: number; // 768px
  lg: number; // 1024px
  xl: number; // 1280px
  '2xl': number; // 1536px
}

const breakpoints: ResponsiveConfig = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

/**
 * Custom hook for responsive design utilities
 */
export const useResponsive = () => {
  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  /**
   * Get current breakpoint based on window width
   */
  const getCurrentBreakpoint = (): Breakpoint => {
    if (windowWidth >= breakpoints['2xl']) return '2xl';
    if (windowWidth >= breakpoints.xl) return 'xl';
    if (windowWidth >= breakpoints.lg) return 'lg';
    if (windowWidth >= breakpoints.md) return 'md';
    if (windowWidth >= breakpoints.sm) return 'sm';
    return 'xs';
  };

  /**
   * Check if current viewport is at or above a specific breakpoint
   */
  const isBreakpointUp = (breakpoint: Breakpoint): boolean => {
    return windowWidth >= breakpoints[breakpoint];
  };

  /**
   * Check if current viewport is below a specific breakpoint
   */
  const isBreakpointDown = (breakpoint: Breakpoint): boolean => {
    return windowWidth < breakpoints[breakpoint];
  };

  /**
   * Check if viewport is mobile (below md)
   */
  const isMobile = windowWidth < breakpoints.md;

  /**
   * Check if viewport is tablet (md to lg)
   */
  const isTablet = windowWidth >= breakpoints.md && windowWidth < breakpoints.lg;

  /**
   * Check if viewport is desktop (lg and above)
   */
  const isDesktop = windowWidth >= breakpoints.lg;

  /**
   * Get responsive value based on current breakpoint
   */
  const getResponsiveValue = <T>(values: Partial<Record<Breakpoint, T>>): T | undefined => {
    const currentBreakpoint = getCurrentBreakpoint();
    const breakpointOrder: Breakpoint[] = ['2xl', 'xl', 'lg', 'md', 'sm', 'xs'];
    
    // Find the first available value starting from current breakpoint and going down
    const currentIndex = breakpointOrder.indexOf(currentBreakpoint);
    for (let i = currentIndex; i < breakpointOrder.length; i++) {
      const bp = breakpointOrder[i];
      if (values[bp] !== undefined) {
        return values[bp];
      }
    }
    
    return undefined;
  };

  /**
   * Get responsive columns count
   */
  const getResponsiveCols = (colsConfig: Partial<Record<Breakpoint, number>>): number => {
    return getResponsiveValue(colsConfig) ?? 1;
  };

  return {
    windowWidth,
    currentBreakpoint: getCurrentBreakpoint(),
    isBreakpointUp,
    isBreakpointDown,
    isMobile,
    isTablet,
    isDesktop,
    getResponsiveValue,
    getResponsiveCols,
    breakpoints,
  };
};

export default useResponsive;