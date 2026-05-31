import { supabase } from './supabase';

export type UserRole = 'it' | 'principal' | 'accountant' | 'teacher' | 'student' | 'parent';

export interface UserProfile {
  id: string;
  full_name: string;
  role: UserRole;
  email: string;
  phone?: string;
  address?: string;
  photo_url?: string;
  is_active: boolean;
  created_at: string;
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data as UserProfile;
}

export async function checkSessionAndRole(expectedRole?: UserRole): Promise<{ session: any; profile: UserProfile } | null> {
  const session = await getSession();
  if (!session) return null;
  const profile = await getUserProfile(session.user.id);
  if (!profile || !profile.is_active) return null;
  if (expectedRole && profile.role !== expectedRole && profile.role !== 'it') return null;
  return { session, profile };
}

export function getRolePath(role: UserRole): string {
  const paths: Record<UserRole, string> = {
    it: '/panels/it',
    principal: '/panels/principal',
    accountant: '/panels/accountant',
    teacher: '/panels/teacher',
    student: '/panels/student',
    parent: '/panels/parent',
  };
  return paths[role] || '/login';
}

export async function logout() {
  await supabase.auth.signOut();
  sessionStorage.clear();
  window.location.hash = '#/login';
  window.location.reload();
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

export function timeAgo(date: string): string {
  const now = new Date();
  const past = new Date(date);
  const diff = now.getTime() - past.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
}

export function generateReceiptNumber(lastNumber?: string): string {
  const year = new Date().getFullYear();
  if (!lastNumber) return `BBES-${year}-00001`;
  const parts = lastNumber.split('-');
  const num = parseInt(parts[2] || '0') + 1;
  return `BBES-${year}-${String(num).padStart(5, '0')}`;
}

export function generateEmployeeId(lastId?: string): string {
  if (!lastId) return 'BBES-T-001';
  const parts = lastId.split('-');
  const num = parseInt(parts[2] || '0') + 1;
  return `BBES-T-${String(num).padStart(3, '0')}`;
}

export function generateStudentId(lastId?: string): string {
  if (!lastId) return 'BBES-S-0001';
  const parts = lastId.split('-');
  const num = parseInt(parts[2] || '0') + 1;
  return `BBES-S-${String(num).padStart(4, '0')}`;
}

export function calculateGrade(marks: number, total: number): string {
  const pct = (marks / total) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  return 'D';
}

export function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  let pass = '';
  for (let i = 0; i < 8; i++) pass += chars.charAt(Math.floor(Math.random() * chars.length));
  return pass;
}
