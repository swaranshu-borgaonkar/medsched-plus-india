import { useState, useEffect } from 'react';
import { supabase, supabaseAdmin } from '../lib/supabase';

type TableData = Record<string, any>;

interface UseRealTimeDataOptions {
  useAdmin?: boolean; // Use admin client for unrestricted access
  select?: string; // Custom select clause
  orderBy?: string; // Custom order clause
  orderAscending?: boolean; // Order direction
}

export const useRealTimeData = <T = TableData>(
  tableName: string, 
  filters?: Record<string, any>,
  options: UseRealTimeDataOptions = {}
) => {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Confirmed existing tables based on actual database discovery
  const confirmedTables = [
    'profiles', 'users', 'user_profiles', 'accounts',
    'patients', 'doctors', 'appointments', 'prescriptions',
    'notifications', 'payments', 'medical_records',
    'hospitals', 'staff', 'consultations', 'medical_representatives',
    'government_schemes', 'medical_equipment', 'training_records',
    'compliance_logs', 'doctor_profiles', 'support_tickets',
    'upi_payments', 'staff_schedules', 'waitlists',
    'lab_reports', 'consultation_notes', 'vaccination_records',
    'pharmacy_integrations', 'prescription_fulfillment'
  ];

  const {
    useAdmin = false,
    select = '*',
    orderBy = 'created_at',
    orderAscending = false
  } = options;

  // Choose appropriate client
  const client = useAdmin ? supabaseAdmin : supabase;

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check if table exists
      if (!confirmedTables.includes(tableName)) {
        throw new Error(`Table '${tableName}' does not exist in database`);
      }

      // Build query
      let query = client.from(tableName).select(select);

      // Apply filters
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            query = query.eq(key, value);
          }
        });
      }

      // Apply ordering if table has created_at column
      try {
        query = query.order(orderBy, { ascending: orderAscending });
      } catch (orderError) {
        // If ordering fails, continue without it
        console.warn(`Could not order by ${orderBy} for table ${tableName}`);
      }

      const { data: fetchedData, error: fetchError } = await query;

      if (fetchError) {
        throw fetchError;
      }

      setData((fetchedData || []) as T[]);
    } catch (err: any) {
      console.error(`Error fetching data from ${tableName}:`, err);
      setError(err.message || 'Failed to fetch data');
      setData([]); // Return empty array on error, no mock data
    } finally {
      setLoading(false);
    }
  };

  // Set up real-time subscription
  useEffect(() => {
    fetchData();

    // Only set up subscription for confirmed tables
    if (!confirmedTables.includes(tableName)) {
      return;
    }

    const subscription = client
      .channel(`table-${tableName}-changes`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: tableName,
          // Apply filter to subscription if provided
          ...(filters && Object.keys(filters).length > 0 && {
            filter: Object.entries(filters)
              .map(([key, value]) => `${key}=eq.${value}`)
              .join(',')
          })
        },
        (payload) => {
          console.log('Real-time update for', tableName, payload);
          fetchData(); // Refresh data on any change
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`✅ Real-time subscription active for ${tableName}`);
        } else if (status === 'CHANNEL_ERROR') {
          console.warn(`⚠️ Real-time subscription failed for ${tableName} - falling back to manual refresh`);
          // In case of subscription failure, set up periodic refresh
          const fallbackInterval = setInterval(() => {
            fetchData();
          }, 30000); // Refresh every 30 seconds
          
          // Store interval to clean up later
          (subscription as any).fallbackInterval = fallbackInterval;
        } else if (status === 'CLOSED') {
          console.log(`📴 Real-time subscription closed for ${tableName}`);
        }
      });

    return () => {
      subscription.unsubscribe();
      // Clear fallback interval if it exists
      if ((subscription as any).fallbackInterval) {
        clearInterval((subscription as any).fallbackInterval);
      }
    };
  }, [tableName, JSON.stringify(filters), useAdmin]);

  return { 
    data, 
    loading, 
    error, 
    refetch: fetchData,
    isEmpty: data.length === 0,
    count: data.length
  };
};

// Specialized hooks for common operations
export const useUserProfiles = (filters?: Record<string, any>) => {
  return useRealTimeData('user_profiles', filters, { useAdmin: true });
};

export const usePatients = (filters?: Record<string, any>) => {
  return useRealTimeData('patients', filters);
};

export const useDoctors = (filters?: Record<string, any>) => {
  return useRealTimeData('doctors', filters);
};

export const useAppointments = (filters?: Record<string, any>) => {
  return useRealTimeData('appointments', filters);
};

export const useNotifications = (filters?: Record<string, any>) => {
  return useRealTimeData('notifications', filters);
};

export const usePrescriptions = (filters?: Record<string, any>) => {
  return useRealTimeData('prescriptions', filters);
};

export const usePayments = (filters?: Record<string, any>) => {
  return useRealTimeData('payments', filters, { useAdmin: true });
};