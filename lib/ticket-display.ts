import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@/lib/ticket-validation";
import type {
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/types/ticket";

export type StatusFilter = TicketStatus | "All";
export type PriorityFilter = TicketPriority | "All";
export type CategoryFilter = TicketCategory | "All";

export interface TicketFilters {
  search: string;
  status: StatusFilter;
  priority: PriorityFilter;
  category: CategoryFilter;
}

export const STATUS_FILTER_OPTIONS: readonly StatusFilter[] = [
  "All",
  ...TICKET_STATUSES,
];

export const PRIORITY_FILTER_OPTIONS: readonly PriorityFilter[] = [
  "All",
  ...TICKET_PRIORITIES,
];

export const CATEGORY_FILTER_OPTIONS: readonly CategoryFilter[] = [
  "All",
  ...TICKET_CATEGORIES,
];

export const CATEGORY_BADGE_STYLES: Record<TicketCategory, string> = {
  Technical: "border-violet-200 bg-violet-50 text-violet-700",
  Billing: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Account: "border-sky-200 bg-sky-50 text-sky-700",
  "Feature Request": "border-amber-200 bg-amber-50 text-amber-700",
  General: "border-slate-200 bg-slate-50 text-slate-600",
};

export const STATUS_SELECT_STYLES: Record<TicketStatus, string> = {
  Open: "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100/70",
  "In Progress":
    "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100/70",
  Resolved:
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70",
};

export const STATUS_DOT_STYLES: Record<TicketStatus, string> = {
  Open: "bg-blue-500",
  "In Progress": "bg-amber-500",
  Resolved: "bg-emerald-500",
};

export const PRIORITY_SELECT_STYLES: Record<TicketPriority, string> = {
  Low: "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100",
  Medium: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100/70",
  High: "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100/70",
  Urgent: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100/70",
};

export const PRIORITY_DOT_STYLES: Record<TicketPriority, string> = {
  Low: "bg-slate-400",
  Medium: "bg-sky-500",
  High: "bg-orange-500",
  Urgent: "bg-rose-500",
};

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const otherYearDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const fullDateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatTicketTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  if (date.getFullYear() !== new Date().getFullYear()) {
    return otherYearDateFormatter.format(date);
  }

  return shortDateFormatter.format(date);
}

export function formatFullTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return fullDateFormatter.format(date);
}

export function ticketMatchesFilters(
  ticket: Ticket,
  filters: TicketFilters,
): boolean {
  if (filters.status !== "All" && ticket.status !== filters.status) {
    return false;
  }
  if (filters.priority !== "All" && ticket.priority !== filters.priority) {
    return false;
  }
  if (filters.category !== "All" && ticket.category !== filters.category) {
    return false;
  }

  const query = filters.search.trim().toLowerCase();
  if (!query) {
    return true;
  }

  return (
    ticket.title.toLowerCase().includes(query) ||
    ticket.customer_name.toLowerCase().includes(query) ||
    ticket.description.toLowerCase().includes(query)
  );
}

export function hasActiveFilters(filters: TicketFilters): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.status !== "All" ||
    filters.priority !== "All" ||
    filters.category !== "All"
  );
}

export function getApiErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "object" && payload !== null && "error" in payload) {
    const message = (payload as { error?: unknown }).error;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return fallback;
}

export function parseTicketsResponse(payload: unknown): Ticket[] | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const tickets = (payload as { tickets?: unknown }).tickets;
  return Array.isArray(tickets) ? (tickets as Ticket[]) : null;
}

export function parseTicketResponse(payload: unknown): Ticket | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const ticket = (payload as { ticket?: unknown }).ticket;
  if (typeof ticket !== "object" || ticket === null) {
    return null;
  }

  return ticket as Ticket;
}
