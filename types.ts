
export type Role = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: Role;
  joinedAt: string;
  totalEarnings: number;
  isBanned?: boolean;
}

export interface Attendance {
  id: string;
  userId: string;
  date: string;
  status: 'present';
  timestamp: string;
}

export interface WorkLog {
  id: string;
  userId: string;
  platform: 'YouTube' | 'TikTok' | 'Facebook' | 'Gmail' | 'Others' | 'Tips' | 'Deduction';
  description: string;
  earning: number;
  date: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}
