import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/types/ticket";

export const TICKET_CATEGORIES = [
  "Technical",
  "Billing",
  "Account",
  "Feature Request",
  "General",
] as const satisfies readonly TicketCategory[];

export const TICKET_PRIORITIES = [
  "Low",
  "Medium",
  "High",
  "Urgent",
] as const satisfies readonly TicketPriority[];

export const TICKET_STATUSES = [
  "Open",
  "In Progress",
  "Resolved",
] as const satisfies readonly TicketStatus[];

export const DEFAULT_TICKET_CATEGORY: TicketCategory = "General";
export const DEFAULT_TICKET_PRIORITY: TicketPriority = "Medium";
export const DEFAULT_TICKET_STATUS: TicketStatus = "Open";

export const UPDATABLE_TICKET_FIELDS = [
  "title",
  "customer_name",
  "description",
  "category",
  "priority",
  "status",
] as const;

export type UpdatableTicketField = (typeof UPDATABLE_TICKET_FIELDS)[number];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isTicketCategory(value: unknown): value is TicketCategory {
  return (
    typeof value === "string" &&
    (TICKET_CATEGORIES as readonly string[]).includes(value)
  );
}

export function isTicketPriority(value: unknown): value is TicketPriority {
  return (
    typeof value === "string" &&
    (TICKET_PRIORITIES as readonly string[]).includes(value)
  );
}

export function isTicketStatus(value: unknown): value is TicketStatus {
  return (
    typeof value === "string" &&
    (TICKET_STATUSES as readonly string[]).includes(value)
  );
}

export function isUpdatableTicketField(
  value: string,
): value is UpdatableTicketField {
  return (UPDATABLE_TICKET_FIELDS as readonly string[]).includes(value);
}

const TICKET_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseTicketId(rawId: string): string | null {
  return TICKET_ID_PATTERN.test(rawId) ? rawId : null;
}
