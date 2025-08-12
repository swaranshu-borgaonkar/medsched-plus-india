import { supabase } from '../lib';

export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers = new Headers(options.headers || {});
  if (session?.access_token) {
    headers.append('Authorization', `Bearer ${session.access_token}`);
  }

  return fetch(url, {
    ...options,
    headers,
  });
};

export const handleApiError = (error: any) => {
  console.error('API Error:', error);
  throw error;
};
