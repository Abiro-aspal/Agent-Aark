/**
 * TypeScript Type Definitions for ServiceNow User Dashboard
 */

export interface UserSummaryRow {
  user_sys_id: string; // 'unassigned' or 32-char hex sys_id
  user_name: string;   // 'Unassigned' or full name
  open_incidents: number;
  open_tasks: number;
  total_open: number;
}

export interface DashboardSummaryResponse {
  success: boolean;
  users: UserSummaryRow[];
  total_open_incidents: number;
  total_open_tasks: number;
  total_open: number;
  unassigned_count: number;
  cachedAt?: string;
  error?: string;
}

export interface UserRecordItem {
  sys_id: string;
  number: string;
  short_description: string;
  state: string;       // Display value e.g. "In Progress", "Open"
  priority: string;    // Display value e.g. "1 - Critical", "2 - High"
  opened_at: string;   // Display value / formatted date
  type: 'incident' | 'task';
  servicenow_url?: string;
}

export interface UserDrilldownResponse {
  success: boolean;
  user_sys_id: string;
  user_name: string;
  type: 'incident' | 'task' | 'all';
  count: number;
  records: UserRecordItem[];
  error?: string;
}

export interface ClosedUserRow {
  user_sys_id: string;
  user_name: string;
  incidents_closed: number;
  tasks_closed: number;
  total_closed: number;
  closed_incomplete?: number;
  closed_skipped?: number;
}

export interface ClosedRecordsResponse {
  success: boolean;
  range: '7d' | '30d' | 'all';
  users: ClosedUserRow[];
  total_incidents_closed: number;
  total_tasks_closed: number;
  total_closed: number;
  cachedAt?: string;
  error?: string;
}

export interface StateCountItem {
  state: string;
  count: number;
  color?: string;
}

export interface PriorityCountItem {
  priority: string;
  count: number;
  color?: string;
}

export interface DashboardKPIsResponse {
  success: boolean;
  total_open_incidents: number;
  total_open_tasks: number;
  p1_p2_open_count: number;
  unassigned_count: number;
  created_today: number;
  closed_today: number;
  tickets_created_today?: number;
  tickets_closed_today?: number;
  by_state: StateCountItem[];
  by_priority: PriorityCountItem[];
  state_distribution?: StateCountItem[];
  priority_distribution?: PriorityCountItem[];
  instance_url?: string;
  cachedAt: string;
  error?: string;
}
