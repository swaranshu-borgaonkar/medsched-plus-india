import type { User as SupabaseUser } from '@supabase/supabase-js';

export type User = SupabaseUser;

export interface UserProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: string;
  practice_type?: string;
  license_number?: string;
  company_name?: string;
  created_at: string;
  updated_at: string;
}

export interface SignUpData {
  firstName: string;
  lastName: string;
  phone?: string;
  role: string;
  practiceType?: string;
  licenseNumber?: string;
  companyName?: string;
}

export interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string, role?: string) => Promise<{ data: any; error: any }>;
  signUp: (email: string, password: string, userData: SignUpData) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<{ error: any }>;
  resetPassword: (email: string) => Promise<{ data: any; error: any }>;
  updatePassword: (newPassword: string) => Promise<{ data: any; error: any }>;
  refreshProfile: () => Promise<void>;
  updateProfile: (profile: UserProfile) => void;
}
export interface NavigationItem {
  id: string;
  name: string;
  label: string;
  icon: string;
  href: string;
  roles?: string[];
}
