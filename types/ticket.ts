export type TicketCategory =
  | "Technical"
  | "Billing"
  | "Account"
  | "Feature Request"
  | "General";

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export type TicketStatus = "Open" | "In Progress" | "Resolved";

export interface Ticket {
  id: number;
  title: string;
  customer_name: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  created_at: string;
}
