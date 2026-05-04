export type UserRole = "user" | "admin";

export type TicketStatus =
  | "waiting"
  | "called"
  | "in_service"
  | "held"
  | "completed"
  | "no_show"
  | "cancelled";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  user_category: string | null;
  student_no: string | null;
  contact_number: string | null;
  avatar_url: string | null;
  preferred_threshold: number;
  notification_settings: NotificationSettings;
  theme: "light" | "dark" | "system";
  created_at?: string;
  updated_at?: string;
};

export type NotificationSettings = {
  notifyWhenSlotsAway: number;
  showNowServing: boolean;
  showEstimatedWait: boolean;
  showPeopleAhead: boolean;
  browserPush: boolean;
};

export type Office = {
  id: string;
  code: string;
  name: string;
  average_service_minutes: number;
  is_open: boolean;
  current_ticket_number: number;
  announcement: string | null;
};

export type TransactionType = {
  id: string;
  office_id: string;
  name: string;
  service_minutes: number;
};

export type QueueTicket = {
  id: string;
  user_id: string | null;
  office_id: string;
  transaction_id: string | null;
  ticket_number: number;
  ticket_code: string;
  status: TicketStatus;
  student_type: string | null;
  concern: string | null;
  source: string;
  priority: boolean;
  presence_confirmed: boolean;
  called_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancelled_reason: string | null;
  created_at: string;
  updated_at: string;
  office_name?: string;
  office_code?: string;
  transaction_name?: string;
  people_ahead?: number;
  estimated_wait_minutes?: number;
  current_serving?: string | null;
};

export type Message = {
  id: string;
  ticket_id: string | null;
  user_id: string | null;
  sender_id: string | null;
  sender_role: UserRole;
  body: string;
  read_at: string | null;
  created_at: string;
};

export type ToastMessage = {
  id: string;
  title: string;
  description?: string;
  tone?: "success" | "error" | "info" | "warning";
  actionLabel?: string;
  onAction?: () => void;
};
