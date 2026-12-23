"use client";

import {
  ChevronDown,
  Clock,
  LoaderCircle,
  Trash,
  UserRound,
} from "lucide-react";

import {
  CATEGORY_BADGE_STYLES,
  PRIORITY_DOT_STYLES,
  PRIORITY_SELECT_STYLES,
  STATUS_SELECT_STYLES,
  formatFullTimestamp,
  formatTicketTimestamp,
} from "@/lib/ticket-display";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@/lib/ticket-validation";
import type {
  Ticket,
  TicketPriority,
  TicketStatus,
} from "@/types/ticket";

interface TicketRowProps {
  ticket: Ticket;
  pending: boolean;
  onStatusChange: (status: TicketStatus) => void;
  onPriorityChange: (priority: TicketPriority) => void;
  onDelete: () => void;
}

const SELECT_CHEVRON =
  "pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 opacity-70";

export function TicketRow({
  ticket,
  pending,
  onStatusChange,
  onPriorityChange,
  onDelete,
}: TicketRowProps) {
  return (
    <li className="p-4 transition-colors hover:bg-slate-50/70 sm:p-5">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3
              className="line-clamp-1 max-w-full text-sm font-semibold leading-5 text-slate-900"
              title={ticket.title}
            >
              {ticket.title}
            </h3>
            <span
              className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${CATEGORY_BADGE_STYLES[ticket.category]}`}
            >
              {ticket.category}
            </span>
            <span className="shrink-0 text-[11px] font-medium text-slate-400 tabular-nums">
              #{ticket.id}
            </span>
          </div>

          <p
            className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500"
            title={ticket.description}
          >
            {ticket.description}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-600">
              <UserRound
                className="size-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span className="truncate">{ticket.customer_name}</span>
            </span>
            <span
              className="hidden h-3 w-px bg-slate-200 sm:inline-block"
              aria-hidden="true"
            />
            <span
              className="inline-flex items-center gap-1.5"
              title={formatFullTimestamp(ticket.created_at)}
            >
              <Clock
                className="size-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <time dateTime={ticket.created_at}>
                {formatTicketTimestamp(ticket.created_at)}
              </time>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          {pending ? (
            <LoaderCircle
              className="size-4 animate-spin text-indigo-500"
              aria-label="Saving changes"
            />
          ) : null}

          <label
            className={`relative inline-flex items-center rounded-xl border py-1.5 pl-2.5 pr-7 text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-indigo-500/30 ${
              STATUS_SELECT_STYLES[ticket.status]
            } ${pending ? "opacity-60" : ""}`}
          >
            <span className="sr-only">Status for {ticket.title}</span>
            <select
              value={ticket.status}
              disabled={pending}
              onChange={(event) =>
                onStatusChange(event.target.value as TicketStatus)
              }
              className="cursor-pointer appearance-none bg-transparent text-inherit outline-none disabled:cursor-not-allowed"
            >
              {TICKET_STATUSES.map((status) => (
                <option key={status} value={status} className="text-slate-900">
                  {status}
                </option>
              ))}
            </select>
            <ChevronDown className={SELECT_CHEVRON} aria-hidden="true" />
          </label>

          <label
            className={`relative inline-flex items-center gap-1.5 rounded-xl border py-1.5 pl-2.5 pr-7 text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-indigo-500/30 ${
              PRIORITY_SELECT_STYLES[ticket.priority]
            } ${pending ? "opacity-60" : ""}`}
          >
            <span
              className={`size-1.5 shrink-0 rounded-full ${PRIORITY_DOT_STYLES[ticket.priority]}`}
              aria-hidden="true"
            />
            <span className="sr-only">Priority for {ticket.title}</span>
            <select
              value={ticket.priority}
              disabled={pending}
              onChange={(event) =>
                onPriorityChange(event.target.value as TicketPriority)
              }
              className="cursor-pointer appearance-none bg-transparent text-inherit outline-none disabled:cursor-not-allowed"
            >
              {TICKET_PRIORITIES.map((priority) => (
                <option
                  key={priority}
                  value={priority}
                  className="text-slate-900"
                >
                  {priority}
                </option>
              ))}
            </select>
            <ChevronDown className={SELECT_CHEVRON} aria-hidden="true" />
          </label>

          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            aria-label={`Delete ticket: ${ticket.title}`}
            title="Delete ticket"
            className="inline-flex size-[30px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
}
