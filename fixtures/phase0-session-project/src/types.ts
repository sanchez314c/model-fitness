export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  assignedTo: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  userId: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface AuthResult {
  success: boolean;
  token?: string;
  error?: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  status: number;
}

export type ApiCallback<T> = (error: Error | null, data?: T) => void;
