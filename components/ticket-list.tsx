"use client";

import {
  CircleExclamationPoint,
  Inbox,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import { TicketRow } from "@/components/ticket-row";
import type { Ticket, TicketPriority, TicketStatus } from "@/types/ticket";

interface TicketListProps {
  tickets: Ticket[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  filtersActive: boolean;
  hasActiveFilterInputs: boolean;
  pendingTicketIds: ReadonlySet<string>;
  onUpdate: (
    id: string,
    patch: Partial<Pick<Ticket, "status" | "priority">>,
  ) => void;
  onDeleteRequest: (ticket: Ticket) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onNewTicket: () => void;
}

const SKELETON_ROWS = [0, 1, 2, 3];

export function TicketList({
  tickets,
  totalCount,
  loading,
  error,
  filtersActive,
  hasActiveFilterInputs,
  pendingTicketIds,
  onUpdate,
  onDeleteRequest,
  onRetry,
  onResetFilters,
  onNewTicket,
}: TicketListProps) {
  const showSkeleton = loading && tickets.length === 0 && !error;
  const showErrorState = !loading && Boolean(error) && tickets.length === 0;
  const showEmptyState = !loading && !error && tickets.length === 0;

  const countLabel = filtersActive
    ? `Showing ${tickets.length}${totalCount > 0 ? ` of ${totalCount}` : ""}`
    : "Newest first";

  return (
    <section
      aria-label="Ticket queue"
      aria-busy={loading}
      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-slate-900">
            Ticket Queue
          </h2>
          <span className="inline-flex min-w-6 items-center justify-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
            {tickets.length}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          {loading && tickets.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-indigo-600">
              <LoaderCircle
                className="size-3.5 animate-spin"
                aria-hidden="true"
              />
              Updating…
            </span>
          ) : (
            <span>{countLabel}</span>
          )}
        </div>
      </div>

      {showSkeleton ? (
        <div role="status">
          <span className="sr-only">Loading tickets…</span>
          <ul className="divide-y divide-slate-100" aria-hidden="true">
            {SKELETON_ROWS.map((row) => (
              <li
                key={row}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-1/3 animate-pulse rounded-md bg-slate-200/70" />
                    <div className="h-4 w-16 animate-pulse rounded-full bg-slate-100" />
                  </div>
                  <div className="h-3 w-4/5 animate-pulse rounded-md bg-slate-100" />
                  <div className="h-3 w-1/3 animate-pulse rounded-md bg-slate-100" />
                </div>
                <div className="flex gap-2">
                  <div className="h-[30px] w-24 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-[30px] w-20 animate-pulse rounded-xl bg-slate-100" />
                  <div className="size-[30px] animate-pulse rounded-xl bg-slate-100" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : showErrorState ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center px-6 py-14 text-center"
        >
          <span className="flex size-12 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-500">
            <CircleExclamationPoint className="size-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3.5 text-sm font-semibold text-slate-900">
            Couldn’t load the ticket queue
          </h3>
          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-slate-500">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : showEmptyState ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400 shadow-inner">
            {filtersActive ? (
              <Search className="size-6" aria-hidden="true" />
            ) : (
              <Inbox className="size-6" aria-hidden="true" />
            )}
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            {filtersActive
              ? "No tickets match your filters"
              : "No tickets in the queue yet"}
          </h3>
          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-slate-500">
            {filtersActive
              ? "Try adjusting your search terms or clearing a filter to see more tickets."
              : "New customer issues will appear here as soon as they arrive. Create one manually to get started."}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {filtersActive || hasActiveFilterInputs ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              >
                <X className="size-3.5" aria-hidden="true" />
                Clear filters
              </button>
            ) : null}
            {!filtersActive ? (
              <button
                type="button"
                onClick={onNewTicket}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                New Ticket
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <>
          {error ? (
            <div
              role="alert"
              className="m-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <CircleExclamationPoint
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>{error}</p>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 sm:self-auto"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : null}

          <ul className="divide-y divide-slate-100">
            {tickets.map((ticket) => (
              <TicketRow
                key={ticket.id}
                ticket={ticket}
                pending={pendingTicketIds.has(ticket.id)}
                onStatusChange={(status: TicketStatus) =>
                  onUpdate(ticket.id, { status })
                }
                onPriorityChange={(priority: TicketPriority) =>
                  onUpdate(ticket.id, { priority })
                }
                onDelete={() => onDeleteRequest(ticket)}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
