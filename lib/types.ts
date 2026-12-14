export interface UserRow {
  id: number;
  username: string;
  password: string;
}

export interface RecordItem {
  id: number;
  full_name: string;
  email: string;
  department: string;
  role: string;
  created_at: string;
}

export interface RecordInput {
  full_name: string;
  email: string;
  department: string;
  role: string;
}

export interface AuthUser {
  id: number;
  username: string;
}
