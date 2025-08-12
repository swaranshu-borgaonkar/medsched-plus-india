import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { supabase, handleAuthOperation } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';
import type { UserProfile, SignUpData, AuthContextType } from '../types/auth';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const initializedRef = useRef(false);

  const loadUserProfile = async (userId: string) => {
    try {
      console.log('🔎 Starting profile lookup for user ID:', userId);
      
      const { data: profileData, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      console.log('🔎 Profile query result:', { profileData, profileError });

      if (profileError) {
        console.error('❌ Error loading user profile:', profileError);
        
        // Check if it's a "no rows" error (profile doesn't exist)
        if (profileError.code === 'PGRST116' || profileError.message.includes('No rows')) {
          console.log('📝 No profile found, creating default profile...');
          const defaultProfile: UserProfile = {
            id: userId,
            user_id: userId,
            first_name: 'User',
            last_name: 'Name',
            phone: '',
            role: 'patient',
            practice_type: '',
            license_number: '',
            company_name: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          setProfile(defaultProfile);
          console.log('✅ Default profile created');
          return;
        } else {
          // Other database error
          console.error('❌ Database error:', profileError);
          throw new Error(`Profile loading failed: ${profileError.message}`);
        }
      }

      if (profileData) {
        console.log('✅ User profile loaded successfully:', {
          role: profileData.role,
          name: `${profileData.first_name} ${profileData.last_name}`,
          id: profileData.id
        });
        setProfile(profileData);
      } else {
        console.warn('⚠️ Profile query succeeded but returned no data');
        // Create default profile as fallback
        const defaultProfile: UserProfile = {
          id: userId,
          user_id: userId,
          first_name: 'User',
          last_name: 'Name',
          phone: '',
          role: 'patient',
          practice_type: '',
          license_number: '',
          company_name: '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setProfile(defaultProfile);
        console.log('✅ Default profile created as fallback');
      }
    } catch (err) {
      console.error('❌ Critical error in loadUserProfile:', err);
      // Don't let this fail the entire auth process
      const defaultProfile: UserProfile = {
        id: userId,
        user_id: userId,
        first_name: 'User',
        last_name: 'Name',
        phone: '',
        role: 'patient',
        practice_type: '',
        license_number: '',
        company_name: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setProfile(defaultProfile);
      console.log('🔄 Emergency fallback profile created');
    }
  };

  useEffect(() => {
    let mounted = true;
    
    // Don't initialize if already done
    if (initializedRef.current) {
      console.log('🔄 Auth already initialized, skipping...');
      return;
    }

    const initializeAuth = async () => {
      try {
        console.log('🔄 Initializing auth...');
        console.log('📡 Supabase URL:', import.meta.env.VITE_SUPABASE_URL?.substring(0, 30) + '...');
        console.log('🔑 Supabase Key:', import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Present' : 'Missing');
        console.log('🔍 Component mounted state at start:', mounted);
        initializedRef.current = true;
        
        console.log('📡 Getting session from Supabase...');
        const { data: { session }, error } = await supabase.auth.getSession();
        console.log('📡 Session response:', { 
          session: session ? 'Found' : 'None', 
          user_id: session?.user?.id, 
          email: session?.user?.email,
          error 
        });
        
        console.log('📡 Full session object:', session);
        console.log('📡 Session user object:', session?.user);
        
        console.log('🔍 Checking for session error...');
        if (error) {
          console.error('❌ Session error:', error);
          setError(error.message);
          if (mounted) {
            setLoading(false);
          }
          return;
        }

        console.log('✅ No session error found');
        console.log('🔍 Checking mounted state before proceeding:', mounted);

        console.log('🔄 Setting user state...');
        setUser(session?.user ?? null);
        console.log('✅ User state set');
        
        if (session?.user) {
          console.log('👤 User found, loading profile for:', session.user.email);
          console.log('📋 About to call loadUserProfile with ID:', session.user.id);
          try {
            await loadUserProfile(session.user.id);
            console.log('✅ Profile loading process completed');
          } catch (profileErr) {
            console.error('❌ Profile loading failed:', profileErr);
          }
        } else {
          console.log('👤 No user session found');
        }
        
        console.log('🔄 Setting loading to false...');
        setLoading(false);
        console.log('✅ Auth initialized');
      } catch (err) {
        console.error('❌ Auth initialization error:', err);
        setError(err instanceof Error ? err.message : 'Authentication failed');
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Add timeout for initialization  
    const safetyTimeout = setTimeout(() => {
      if (loading) {
        console.log('⚠️ Auth initialization timeout, proceeding with no user...');
        setLoading(false);
        setUser(null);
        setProfile(null);
      }
    }, 5000); // 5 seconds timeout

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔄 Auth event:', event, 'session:', session ? 'present' : 'null');

      if (event === 'SIGNED_IN' && session?.user) {
        console.log('✅ User signed in, setting states...');
        setUser(session.user);
        setError(null);
        
        try {
          await loadUserProfile(session.user.id);
        } catch (profileError) {
          console.error('❌ Profile loading error after sign in:', profileError);
        }
        
        setLoading(false);
        console.log('🎯 Sign in complete, loading set to false');
      } else if (event === 'SIGNED_OUT') {
        console.log('👋 User signed out, clearing states...');
        setUser(null);
        setProfile(null);
        setError(null);
        setLoading(false);
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('🔄 Token refreshed');
        setUser(session?.user ?? null);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(safetyTimeout);
      subscription.unsubscribe();
    };
  }, []); // Empty dependency array - run only once

  const signIn = async (email: string, password: string, role?: string) => {
    return handleAuthOperation(async () => {
      console.log('🚀 Starting sign in process...');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      
      console.log('📡 Sign in response:', { 
        user: data?.user ? 'Found' : 'None', 
        error: error?.message || 'None' 
      });
      
      if (data?.user && !error) {
        console.log('✅ Sign in successful, setting user state immediately...');
        setUser(data.user);
        setError(null);
        
        try {
          console.log('📋 Loading user profile...');
          await loadUserProfile(data.user.id);
          
          // If role is provided and no existing profile, create with selected role
          if (role && !profile) {
            const profileWithRole: UserProfile = {
              id: data.user.id,
              user_id: data.user.id,
              first_name: data.user.user_metadata?.first_name || 'User',
              last_name: data.user.user_metadata?.last_name || 'Name',
              phone: data.user.phone || '',
              role: role as any,
              practice_type: role === 'doctor' ? 'private' : '',
              license_number: '',
              company_name: '',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            setProfile(profileWithRole);
            console.log('👤 Profile set with role:', role);
          }
          
          console.log('🎯 Sign in complete - user and profile ready');
        } catch (profileError) {
          console.error('❌ Profile loading error during sign in:', profileError);
        }
      }
      
      return { data, error };
    });
  };

  const signUp = async (email: string, password: string, userData: SignUpData) => {
    return handleAuthOperation(async () => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            first_name: userData.firstName,
            last_name: userData.lastName,
            role: userData.role,
            phone: userData.phone,
            practice_type: userData.practiceType,
            license_number: userData.licenseNumber,
            company_name: userData.companyName,
          },
        },
      });
      
      // If signup successful, create profile in user_profiles table
      if (data.user && !error) {
        try {
          const { error: profileError } = await supabase
            .from('user_profiles')
            .insert([
              {
                user_id: data.user.id,
                first_name: userData.firstName,
                last_name: userData.lastName,
                phone: userData.phone || '',
                role: userData.role,
                language_preference: 'en',
                preferred_language: 'en',
                timezone: 'Asia/Kolkata',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              }
            ]);
          
          if (profileError) {
            console.error('Error creating user profile:', profileError);
            // Don't fail the entire signup if profile creation fails
          } else {
            console.log('✅ User profile created successfully');
          }
          
          // If user is a doctor, also create doctor record
          if (userData.role === 'doctor' && userData.licenseNumber) {
            const { error: doctorError } = await supabase
              .from('doctors')
              .insert([
                {
                  user_id: data.user.id,
                  license_number: userData.licenseNumber,
                  specialty: 'General Medicine', // Default specialty
                  experience_years: 0,
                  consultation_fee: 500,
                  bio: `Dr. ${userData.firstName} ${userData.lastName}`,
                  languages: ['en'],
                  online_consultation_enabled: true,
                  consultation_duration: 30,
                  verified: false,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                }
              ]);
            
            if (doctorError) {
              console.error('Error creating doctor profile:', doctorError);
            } else {
              console.log('✅ Doctor profile created successfully');
            }
          }
          
        } catch (profileErr) {
          console.error('Error in profile creation process:', profileErr);
        }
      }
      
      return { data, error };
    });
  };

  const signOut = async () => {
    try {
      console.log('🔄 Signing out...');
      
      // Clear state immediately for instant UI response
      setUser(null);
      setProfile(null);
      setError(null);
      initializedRef.current = false;
      setLoading(false); // Set loading false immediately
      
      // Clear localStorage
      localStorage.clear();
      
      // Sign out from Supabase (async, don't wait)
      supabase.auth.signOut().catch(err => {
        console.error('❌ Supabase signOut error:', err);
      });
      
      console.log('✅ Logout successful');
      
      return { error: null };
    } catch (err) {
      console.error('❌ Logout error:', err);
      const error = err instanceof Error ? err : new Error('Logout failed');
      setError(error.message);
      setLoading(false);
      return { error };
    }
  };

  const resetPassword = async (email: string) => {
    return handleAuthOperation(async () => {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`
      });
      return { data, error };
    });
  };

  const updatePassword = async (newPassword: string) => {
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    return { data, error };
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await loadUserProfile(user.id);
    }
  };

  const updateProfile = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
  };

  const value: AuthContextType = {
    user,
    profile,
    loading,
    error,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    refreshProfile,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;
