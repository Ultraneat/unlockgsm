/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

// Supabase credentials configured for NextGenUnlockGSM
export const SUPABASE_URL = 
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_URL) || 
  'https://mpvmggkhhqdrodfjucom.supabase.co';

export const SUPABASE_ANON_KEY = 
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY) || 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wdm1nZ2toaHFkcm9kZmp1Y29tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk0NjA2OTksImV4cCI6MjEwNTAzNjY5OX0.cKuC2RUXs4TpBJhQip_f685PFWmCOG_nKbFe2Xsg4UM';

// Public Supabase Client with Realtime subscriptions
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
