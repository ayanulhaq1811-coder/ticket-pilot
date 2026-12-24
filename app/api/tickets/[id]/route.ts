import { supabase } from "@/lib/supabase";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  UPDATABLE_TICKET_FIELDS,
  isNonEmptyString,
  isRecord,
  isTicketCategory,
  isTicketPriority,
  isTicketStatus,
  isUpdatableTicketField,
  parseTicketId,
} from "@/lib/ticket-validation";
import type { Ticket } from "@/types/ticket";

type RouteContext = { params: Promise<{ id: string }> };
type TicketUpdate = Partial<Omit<Ticket, "id" | "created_at">>;

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseTicketId(rawId);

    if (id === null) {
      return jsonError("Invalid ticket id. It must be a valid UUID.", 400);
    }

    const { data: ticket, error } = await supabase
      .from("tickets")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Failed to fetch ticket:", error.message);
      return jsonError("Failed to fetch ticket.", 500);
    }

    if (!ticket) {
      return jsonError("Ticket not found.", 404);
    }

    return Response.json({ ticket });
  } catch (error) {
    console.error("Unexpected error fetching ticket:", error);
    return jsonError("Failed to fetch ticket.", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseTicketId(rawId);

    if (id === null) {
      return jsonError("Invalid ticket id. It must be a valid UUID.", 400);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body.", 400);
    }

    if (!isRecord(body)) {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const unknownFields = Object.keys(body).filter(
      (key) => !isUpdatableTicketField(key),
    );

    if (unknownFields.length > 0) {
      return jsonError(
        `Fields not allowed for update: ${unknownFields.join(", ")}. Allowed fields: ${UPDATABLE_TICKET_FIELDS.join(", ")}.`,
        400,
      );
    }

    const updates: TicketUpdate = {};
    const errors: string[] = [];

    const title = body.title;
    if (title !== undefined) {
      if (!isNonEmptyString(title)) {
        errors.push("title must be a non-empty string");
      } else {
        updates.title = title.trim();
      }
    }

    const customerName = body.customer_name;
    if (customerName !== undefined) {
      if (!isNonEmptyString(customerName)) {
        errors.push("customer_name must be a non-empty string");
      } else {
        updates.customer_name = customerName.trim();
      }
    }

    const description = body.description;
    if (description !== undefined) {
      if (!isNonEmptyString(description)) {
        errors.push("description must be a non-empty string");
      } else {
        updates.description = description.trim();
      }
    }

    const category = body.category;
    if (category !== undefined) {
      if (isTicketCategory(category)) {
        updates.category = category;
      } else {
        errors.push(
          `category must be one of: ${TICKET_CATEGORIES.join(", ")}`,
        );
      }
    }

    const priority = body.priority;
    if (priority !== undefined) {
      if (isTicketPriority(priority)) {
        updates.priority = priority;
      } else {
        errors.push(
          `priority must be one of: ${TICKET_PRIORITIES.join(", ")}`,
        );
      }
    }

    const status = body.status;
    if (status !== undefined) {
      if (isTicketStatus(status)) {
        updates.status = status;
      } else {
        errors.push(`status must be one of: ${TICKET_STATUSES.join(", ")}`);
      }
    }

    if (errors.length > 0) {
      return jsonError(`Validation failed: ${errors.join("; ")}.`, 400);
    }

    if (Object.keys(updates).length === 0) {
      return jsonError("At least one updatable field must be provided.", 400);
    }

    const { data: ticket, error } = await supabase
      .from("tickets")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Failed to update ticket:", error.message);
      return jsonError("Failed to update ticket.", 500);
    }

    if (!ticket) {
      return jsonError("Ticket not found.", 404);
    }

    return Response.json({ ticket });
  } catch (error) {
    console.error("Unexpected error updating ticket:", error);
    return jsonError("Failed to update ticket.", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id: rawId } = await context.params;
    const id = parseTicketId(rawId);

    if (id === null) {
      return jsonError("Invalid ticket id. It must be a valid UUID.", 400);
    }

    const { data: deletedTicket, error } = await supabase
      .from("tickets")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Failed to delete ticket:", error.message);
      return jsonError("Failed to delete ticket.", 500);
    }

    if (!deletedTicket) {
      return jsonError("Ticket not found.", 404);
    }

    return Response.json({ deleted: true, id });
  } catch (error) {
    console.error("Unexpected error deleting ticket:", error);
    return jsonError("Failed to delete ticket.", 500);
  }
}
