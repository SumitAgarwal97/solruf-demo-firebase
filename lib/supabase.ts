
import { createClient } from 'https://esm.sh/@supabase/supabase-js@^2.45.0';

// Replace these with your real values from Supabase Dashboard > Settings > API
const supabaseUrl = 'https://jgxckujvlnihwzaiegiv.supabase.co'; 
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpneGNrdWp2bG5paHd6YWllZ2l2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgxMTU0MjEsImV4cCI6MjA4MzY5MTQyMX0.6_aE9Vu_7yrngfjw0J7g6HLyOxV_mNxp9FD8c_4B8DI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = () => {
  return !supabaseUrl.includes('your-project-id') && !supabaseAnonKey.includes('your-actual-anon');
};
