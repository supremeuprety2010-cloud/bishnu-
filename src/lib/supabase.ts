import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://mzselhyepvhobcmdtwmi.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im16c2VsaHllcHZob2JjbWR0d21pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAyMDA2MDUsImV4cCI6MjA5NTc3NjYwNX0.RwQa-skMnWjyIhxZwmYZOOjvs74I1jT8rcwoidgXD8Y';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export { SUPABASE_URL, SUPABASE_ANON_KEY };
