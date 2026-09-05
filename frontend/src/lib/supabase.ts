/**
 * NAVRA — Supabase Client Initialization.
 * 
 * Provides centralized Supabase client for Realtime alerts and database synchronization.
 * Safe for browser execution using the anonymous public key.
 */

import { createClient } from '@supabase/supabase-js';

// Default to production project configuration if not overridden by environment variables
const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://vhhclwnugvdcodfvptxc.supabase.co';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZoaGNsd251Z3ZkY29kZnZwdHhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg0NTU1NzIsImV4cCI6MjEwNDAzMTU3Mn0.oGaynyKYQHNwD7TAAOMXWwm-iFaVhxXynT18OHzacM4';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false, // NAVRA maintains its own verified session tokens
    autoRefreshToken: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
