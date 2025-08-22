import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL! || 'https://bbgrynocxwnrqbhmehau.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJiZ3J5bm9jeHducnFiaG1laGF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU1NzM3MTQsImV4cCI6MjA3MTE0OTcxNH0.so0ZET2NKX2K84RMVCDMCdZVE39qT4-EWlu_mXsR8qY'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
