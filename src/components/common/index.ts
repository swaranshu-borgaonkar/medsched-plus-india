// Export all common components for clean imports
export { default as Header } from './Header';
export { default as Navigation } from './Navigation';
export {
  default as Spinner,
  LoadingOverlay,
  InlineSpinner,
  ButtonSpinner,
} from './Spinner';

// Re-export types that might be needed
export type { default as SpinnerProps } from './Spinner';
