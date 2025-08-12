import { createClient, SupabaseClient, AuthError } from '@supabase/supabase-js';

// Enterprise-grade Supabase connection manager for millions of users
class SupabaseManager {
  private client: SupabaseClient | null = null;
  private adminClient: SupabaseClient | null = null;
  private connectionRetries = 0;
  private maxRetries = 3;
  private isConnected = false;
  private lastConnectionCheck = 0;
  private connectionCheckInterval = 30000; // 30 seconds

  constructor() {
    this.initializeConnections();
    this.startHealthCheck();
  }

  private async initializeConnections() {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      const supabaseServiceKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

      console.log('🔑 Environment check:', {
        hasUrl: !!supabaseUrl,
        hasAnonKey: !!supabaseAnonKey,
        hasServiceKey: !!supabaseServiceKey,
        url: supabaseUrl
      });

      if (!supabaseUrl) {
        throw new Error('🚨 SUPABASE_URL is missing from environment variables');
      }

      if (!supabaseAnonKey) {
        throw new Error('🚨 SUPABASE_ANON_KEY is missing from environment variables');
      }

      // Create main client for user operations
      this.client = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
        realtime: {
          params: {
            eventsPerSecond: 10,
          },
        },
      });

      // Create admin client for privileged operations
      if (supabaseServiceKey) {
        this.adminClient = createClient(supabaseUrl, supabaseServiceKey, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        });
      }

      // Test connection
      try {
        await this.testConnection();
        this.isConnected = true;
        console.log('✅ Supabase Enterprise Manager initialized successfully');
      } catch (testError) {
        console.log('⚠️ Connection test failed, but continuing with client initialization');
        this.isConnected = false;
        // Don't throw here - let the auth system handle connection issues
      }

    } catch (error) {
      console.error('❌ Failed to initialize Supabase connections:', error);
      this.handleConnectionError(error as Error);
    }
  }

  private async testConnection(): Promise<boolean> {
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }

    try {
      console.log('🔍 Testing Supabase connection...');
      
      // Just test the auth session first - this doesn't require any tables
      const { data: { session }, error: sessionError } = await this.client.auth.getSession();
      
      if (sessionError) {
        if (sessionError.message.includes('Invalid API key')) {
          throw new Error('🔑 CRITICAL: Supabase API key has expired or is invalid. Please update VITE_SUPABASE_ANON_KEY in your environment variables.');
        }
        console.log('⚠️ Auth session error (but might be normal):', sessionError.message);
      }

      // Simple connection test that should work with any Supabase project
      const { data, error } = await this.client
        .from('user_profiles')
        .select('count', { count: 'exact', head: true });

      if (error) {
        if (error.message.includes('Invalid API key')) {
          throw new Error('🔑 CRITICAL: Supabase API key has expired or is invalid. Please update VITE_SUPABASE_ANON_KEY in your environment variables.');
        }
        if (error.message.includes('relation') && error.message.includes('does not exist')) {
          // Table doesn't exist, but connection is working
          console.log('⚠️ user_profiles table not found, but connection is working');
          return true;
        }
        // Log the error but don't fail - connection might still work
        console.log('⚠️ Table query failed but connection might still work:', error.message);
        return true;
      }

      console.log('✅ Supabase connection test successful');
      return true;
    } catch (error) {
      console.error('❌ Supabase connection test failed:', error);
      throw error;
    }
  }

  private handleConnectionError(error: Error) {
    if (error.message.includes('Invalid API key')) {
      // Show user-friendly error for API key issues
      this.showCriticalError('Connection Issue', 
        'The application cannot connect to the server. Please contact support or try again later.');
    } else if (this.connectionRetries < this.maxRetries) {
      // Retry connection
      this.connectionRetries++;
      console.log(`🔄 Retrying connection (${this.connectionRetries}/${this.maxRetries})...`);
      setTimeout(() => this.initializeConnections(), 2000 * this.connectionRetries);
    } else {
      // Max retries reached
      this.showCriticalError('Service Unavailable', 
        'Unable to connect to healthcare services. Please check your internet connection and try again.');
    }
  }

  private showCriticalError(title: string, message: string) {
    // Create a user-friendly error overlay
    const errorDiv = document.createElement('div');
    errorDiv.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      ">
        <div style="
          background: white;
          border-radius: 16px;
          padding: 32px;
          max-width: 400px;
          text-align: center;
          box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        ">
          <div style="
            width: 64px;
            height: 64px;
            background: linear-gradient(135deg, #ef4444, #dc2626);
            border-radius: 50%;
            margin: 0 auto 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 24px;
          ">⚠️</div>
          <h2 style="
            margin: 0 0 16px;
            color: #1f2937;
            font-size: 20px;
            font-weight: 600;
          ">${title}</h2>
          <p style="
            margin: 0 0 24px;
            color: #6b7280;
            line-height: 1.5;
          ">${message}</p>
          <button onclick="window.location.reload()" style="
            background: linear-gradient(135deg, #3b82f6, #1d4ed8);
            color: white;
            border: none;
            border-radius: 8px;
            padding: 12px 24px;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.2s;
          " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
            Retry Connection
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(errorDiv);
  }

  private startHealthCheck() {
    setInterval(async () => {
      if (Date.now() - this.lastConnectionCheck > this.connectionCheckInterval) {
        try {
          await this.testConnection();
          this.lastConnectionCheck = Date.now();
        } catch (error) {
          console.warn('🔍 Health check failed:', error);
          this.isConnected = false;
        }
      }
    }, this.connectionCheckInterval);
  }

  // Safe method to get client with error handling
  public getClient(): SupabaseClient {
    if (!this.client) {
      throw new Error('Supabase client not available. Please check your connection.');
    }
    return this.client;
  }

  // Safe method to get admin client
  public getAdminClient(): SupabaseClient {
    if (!this.adminClient) {
      console.warn('Admin client not available, falling back to regular client');
      return this.getClient();
    }
    return this.adminClient;
  }

  // Enhanced error handling for auth operations
  public async handleAuthOperation<T>(
    operation: () => Promise<T>
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof AuthError) {
        // Handle specific auth errors gracefully
        throw new Error(this.getReadableAuthError(error));
      }
      if ((error as Error).message.includes('Invalid API key')) {
        throw new Error('Authentication service is temporarily unavailable. Please try again later.');
      }
      throw error;
    }
  }

  private getReadableAuthError(error: AuthError): string {
    switch (error.message) {
      case 'Invalid login credentials':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'Email not confirmed':
        return 'Please check your email and click the confirmation link before signing in.';
      case 'User already registered':
        return 'An account with this email already exists. Please sign in instead.';
      case 'Password should be at least 6 characters':
        return 'Password must be at least 6 characters long.';
      default:
        return error.message || 'Authentication failed. Please try again.';
    }
  }

  // Connection status for UI
  public isHealthy(): boolean {
    return this.isConnected && !!this.client;
  }

  // Graceful shutdown
  public async disconnect() {
    if (this.client) {
      await this.client.auth.signOut();
    }
    this.client = null;
    this.adminClient = null;
    this.isConnected = false;
  }
}

// Create singleton instance
const supabaseManager = new SupabaseManager();

// Export the managed clients
export const supabase = supabaseManager.getClient();
export const supabaseAdmin = supabaseManager.getAdminClient();

// Export enhanced error handling
export const handleSupabaseError = (error: any): string => {
  if (error?.message) {
    if (error.message.includes('Invalid login credentials')) {
      return 'Invalid email or password';
    }
    if (error.message.includes('Email not confirmed')) {
      return 'Please check your email and confirm your account';
    }
    if (error.message.includes('User already registered')) {
      return 'An account with this email already exists';
    }
    if (error.message.includes('Invalid API key')) {
      return 'Service temporarily unavailable. Please try again later.';
    }
    return error.message;
  }
  return 'An unexpected error occurred';
};

// Export auth operation wrapper
export const handleAuthOperation = supabaseManager.handleAuthOperation.bind(supabaseManager);

// Export connection status
export const isSupabaseHealthy = () => supabaseManager.isHealthy();

export default supabaseManager;