import type { NextRequest } from "next/server";

import { supabase } from "@/lib/supabase";
import {
  DEFAULT_TICKET_CATEGORY,
  DEFAULT_TICKET_PRIORITY,
  DEFAULT_TICKET_STATUS,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  isRecord,
  isTicketCategory,
  isTicketPriority,
  isTicketStatus,
} from "@/lib/ticket-validation";
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/types/ticket";

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function buildSearchPattern(search: string): string {
  // PostgREST's `or` filter uses commas and parentheses as syntax, so quote
  // the pattern only when the search term contains those reserved characters.
  if (!/[(),"]/.test(search)) {
    return `%${search}%`;
  }

  const escaped = search.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"%${escaped}%"`;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    const status = searchParams.get("status")?.trim() ?? "";
    const priority = searchParams.get("priority")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const search = searchParams.get("search")?.trim() ?? "";

    let query = supabase.from("tickets").select("*");

    if (status) {
      if (!isTicketStatus(status)) {
        return jsonError(
          `Invalid status filter. Allowed values: ${TICKET_STATUSES.join(", ")}.`,
          400,
        );
      }
      query = query.eq("status", status);
    }

    if (priority) {
      if (!isTicketPriority(priority)) {
        return jsonError(
          `Invalid priority filter. Allowed values: ${TICKET_PRIORITIES.join(", ")}.`,
          400,
        );
      }
      query = query.eq("priority", priority);
    }

    if (category) {
      if (!isTicketCategory(category)) {
        return jsonError(
          `Invalid category filter. Allowed values: ${TICKET_CATEGORIES.join(", ")}.`,
          400,
        );
      }
      query = query.eq("category", category);
    }

    if (search) {
      const pattern = buildSearchPattern(search);
      query = query.or(
        `title.ilike.${pattern},customer_name.ilike.${pattern},description.ilike.${pattern}`,
      );
    }

    const { data: tickets, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) {
      console.error("Failed to fetch tickets:", error.message);
      return jsonError("Failed to fetch tickets.", 500);
    }

    return Response.json({ tickets: tickets ?? [] });
  } catch (error) {
    console.error("Unexpected error fetching tickets:", error);
    return jsonError("Failed to fetch tickets.", 500);
  }
}

export async function POST(request: Request) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON body.", 400);
    }

    if (!isRecord(body)) {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const customerName =
      typeof body.customer_name === "string" ? body.customer_name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";

    const errors: string[] = [];

    if (!title) {
      errors.push("title is required and must be a non-empty string");
    }
    if (!customerName) {
      errors.push("customer_name is required and must be a non-empty string");
    }
    if (!description) {
      errors.push("description is required and must be a non-empty string");
    }

    let category: TicketCategory = DEFAULT_TICKET_CATEGORY;
    if (body.category !== undefined) {
      if (isTicketCategory(body.category)) {
        category = body.category;
      } else {
        errors.push(
          `category must be one of: ${TICKET_CATEGORIES.join(", ")}`,
        );
      }
    }

    let priority: TicketPriority = DEFAULT_TICKET_PRIORITY;
    if (body.priority !== undefined) {
      if (isTicketPriority(body.priority)) {
        priority = body.priority;
      } else {
        errors.push(
          `priority must be one of: ${TICKET_PRIORITIES.join(", ")}`,
        );
      }
    }

    let status: TicketStatus = DEFAULT_TICKET_STATUS;
    if (body.status !== undefined) {
      if (isTicketStatus(body.status)) {
        status = body.status;
      } else {
        errors.push(`status must be one of: ${TICKET_STATUSES.join(", ")}`);
      }
    }

    if (errors.length > 0) {
      return jsonError(`Validation failed: ${errors.join("; ")}.`, 400);
    }

    const { data: ticket, error } = await supabase
      .from("tickets")
      .insert({
        title,
        customer_name: customerName,
        description,
        category,
        priority,
        status,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Failed to create ticket:", error.message);
      return jsonError("Failed to create ticket.", 500);
    }

    if (!ticket) {
      return jsonError("Failed to create ticket.", 500);
    }

    return Response.json({ ticket }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error creating ticket:", error);
    return jsonError("Failed to create ticket.", 500);
  }
}
