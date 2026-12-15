export type RecordStatus = "Active" | "Onboarding" | "On Leave" | "Inactive";

export type RecordType = "Employee" | "Student" | "Contractor" | "Faculty";

export const RECORD_STATUSES: readonly RecordStatus[] = [
  "Active",
  "Onboarding",
  "On Leave",
  "Inactive",
] as const;

export const RECORD_TYPES: readonly RecordType[] = [
  "Employee",
  "Student",
  "Contractor",
  "Faculty",
] as const;

export interface UserRow {
  id: number;
  username: string;
  password: string;
  created_at?: string;
}

export interface RecordItem {
  id: number;
  full_name: string;
  email: string;
  department: string;
  role: string;
  record_type: RecordType;
  status: RecordStatus;
  phone: string | null;
  location: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecordInput {
  full_name: string;
  email: string;
  department: string;
  role: string;
  record_type: RecordType;
  status: RecordStatus;
  phone: string | null;
  location: string | null;
  notes: string | null;
}

export interface AuthUser {
  id: number;
  username: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DepartmentStat {
  department: string;
  count: number;
}

export interface StatusStat {
  status: RecordStatus;
  count: number;
}

export interface TypeStat {
  record_type: RecordType;
  count: number;
}

export interface RecordStats {
  total: number;
  active: number;
  onboarding: number;
  onLeave: number;
  inactive: number;
  departmentsCount: number;
  recentCount: number;
  byDepartment: DepartmentStat[];
  byStatus: StatusStat[];
  byType: TypeStat[];
}

export interface ActivityLogItem {
  id: number;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  summary: string;
  created_at: string;
}
