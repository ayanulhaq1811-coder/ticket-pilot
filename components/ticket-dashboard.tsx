"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CircleExclamationPoint,
  Plus,
  RefreshCw,
  Ticket as TicketIcon,
  X,
} from "lucide-react";

import { AiTriageAssistant } from "@/components/ai-triage-assistant";
import { ConfirmDeleteModal } from "@/components/confirm-delete-modal";
import { KpiCards } from "@/components/kpi-cards";
import { NewTicketModal } from "@/components/new-ticket-modal";
import { SearchFilterBar } from "@/components/search-filter-bar";
import { TicketList } from "@/components/ticket-list";
import { ToastStack, useToastQueue } from "@/components/toast";
import {
  getApiErrorMessage,
  hasActiveFilters,
  parseTicketResponse,
  parseTicketsResponse,
  ticketMatchesFilters,
  type CategoryFilter,
  type PriorityFilter,
  type StatusFilter,
  type TicketFilters,
} from "@/lib/ticket-display";
import type {
  Ticket,
  TicketPriority,
  TicketStatus,
} from "@/types/ticket";

const SEARCH_DEBOUNCE_MS = 300;

function truncateLabel(value: string, maxLength: number): string {
  return value.length > maxLength
    ? `${value.slice(0, maxLength - 1).trimEnd()}…`
    : value;
}

export function TicketDashboard() {
  // Full, unfiltered queue — powers the live KPI cards.
  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryRefreshKey, setSummaryRefreshKey] = useState(0);

  // Server-filtered queue — powers the ticket list.
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [listRefreshKey, setListRefreshKey] = useState(0);

  // Search + filters.
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("All");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");
  const searchTimerRef = useRef<number | null>(null);

  // Mutations + dialogs.
  const [pendingTicketIds, setPendingTicketIds] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);
  const [ticketPendingDelete, setTicketPendingDelete] = useState<Ticket | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { toasts, pushToast, dismissToast } = useToastQueue();

  useEffect(() => {
    return () => {
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    const search = debouncedSearch.trim();
    if (search) params.set("search", search);
    if (statusFilter !== "All") params.set("status", statusFilter);
    if (priorityFilter !== "All") params.set("priority", priorityFilter);
    if (categoryFilter !== "All") params.set("category", categoryFilter);
    return params.toString();
  }, [debouncedSearch, statusFilter, priorityFilter, categoryFilter]);

  const effectiveFilters: TicketFilters = {
    search: debouncedSearch,
    status: statusFilter,
    priority: priorityFilter,
    category: categoryFilter,
  };
  const filtersActive = hasActiveFilters(effectiveFilters);
  const hasFilterInputs =
    searchInput.trim() !== "" ||
    statusFilter !== "All" ||
    priorityFilter !== "All" ||
    categoryFilter !== "All";
  const searchPending = searchInput.trim() !== debouncedSearch;
  const hasConnectionIssue = Boolean(listError || summaryError);

  // Load the full queue for KPI totals.
  useEffect(() => {
    const controller = new AbortController();

    async function loadSummary() {
      try {
        const response = await fetch("/api/tickets", {
          signal: controller.signal,
          cache: "no-store",
        });
        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(
              payload,
              "Failed to load queue totals. Please try again.",
            ),
          );
        }

        const nextTickets = parseTicketsResponse(payload);
        if (!nextTickets) {
          throw new Error(
            "The server returned an unexpected response while loading queue totals.",
          );
        }

        setAllTickets(nextTickets);
        setSummaryError(null);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setSummaryError(
          error instanceof Error
            ? error.message
            : "Failed to load queue totals. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setSummaryLoading(false);
        }
      }
    }

    void loadSummary();
    return () => controller.abort();
  }, [summaryRefreshKey]);

  // Load the filtered queue whenever the query changes.
  useEffect(() => {
    const controller = new AbortController();

    async function loadTickets() {
      try {
        const response = await fetch(
          `/api/tickets${queryString ? `?${queryString}` : ""}`,
          {
            signal: controller.signal,
            cache: "no-store",
          },
        );
        const payload: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(
              payload,
              "Failed to load tickets. Please try again.",
            ),
          );
        }

        const nextTickets = parseTicketsResponse(payload);
        if (!nextTickets) {
          throw new Error(
            "The server returned an unexpected response while loading tickets.",
          );
        }

        setTickets(nextTickets);
        setListError(null);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setListError(
          error instanceof Error
            ? error.message
            : "Failed to load tickets. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setListLoading(false);
        }
      }
    }

    void loadTickets();
    return () => controller.abort();
  }, [queryString, listRefreshKey]);

  function clearSearchTimer() {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  }

  function handleSearchChange(value: string) {
    setSearchInput(value);
    clearSearchTimer();

    const nextSearch = value.trim();
    if (nextSearch === debouncedSearch) {
      return;
    }

    searchTimerRef.current = window.setTimeout(() => {
      searchTimerRef.current = null;
      setDebouncedSearch(nextSearch);
      setListLoading(true);
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleClearSearch() {
    clearSearchTimer();
    setSearchInput("");
    if (debouncedSearch !== "") {
      setDebouncedSearch("");
      setListLoading(true);
    }
  }

  function handleStatusChange(value: StatusFilter) {
    if (value === statusFilter) return;
    setStatusFilter(value);
    setListLoading(true);
  }

  function handlePriorityChange(value: PriorityFilter) {
    if (value === priorityFilter) return;
    setPriorityFilter(value);
    setListLoading(true);
  }

  function handleCategoryChange(value: CategoryFilter) {
    if (value === categoryFilter) return;
    setCategoryFilter(value);
    setListLoading(true);
  }

  function handleResetFilters() {
    clearSearchTimer();
    const hadEffectiveQuery =
      debouncedSearch !== "" ||
      statusFilter !== "All" ||
      priorityFilter !== "All" ||
      categoryFilter !== "All";

    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setCategoryFilter("All");

    if (hadEffectiveQuery) {
      setListLoading(true);
    }
  }

  function handleRetryAll() {
    setListError(null);
    setSummaryError(null);
    setListLoading(true);
    if (allTickets.length === 0) {
      setSummaryLoading(true);
    }
    setListRefreshKey((key) => key + 1);
    setSummaryRefreshKey((key) => key + 1);
  }

  function handleTicketCreated(ticket: Ticket) {
    setIsNewTicketOpen(false);
    setAllTickets((previous) => [
      ticket,
      ...previous.filter((item) => item.id !== ticket.id),
    ]);
    if (ticketMatchesFilters(ticket, effectiveFilters)) {
      setTickets((previous) => [
        ticket,
        ...previous.filter((item) => item.id !== ticket.id),
      ]);
    }
    setListRefreshKey((key) => key + 1);
    setSummaryRefreshKey((key) => key + 1);
    pushToast({
      tone: "success",
      title: "Ticket created",
      description: `#${ticket.id} “${truncateLabel(ticket.title, 60)}” was added to the live queue.`,
    });
  }

  async function handleUpdateTicket(
    id: string,
    patch: Partial<Pick<Ticket, "status" | "priority">>,
  ) {
    if (pendingTicketIds.has(id)) {
      return;
    }

    const current =
      tickets.find((ticket) => ticket.id === id) ??
      allTickets.find((ticket) => ticket.id === id);
    if (!current) {
      return;
    }

    if (
      (patch.status === undefined || patch.status === current.status) &&
      (patch.priority === undefined || patch.priority === current.priority)
    ) {
      return;
    }

    const previousStatus: TicketStatus = current.status;
    const previousPriority: TicketPriority = current.priority;
    const filtersAtRequest = effectiveFilters;

    setPendingTicketIds((previous) => new Set(previous).add(id));
    setTickets((previous) =>
      previous.map((ticket) =>
        ticket.id === id ? { ...ticket, ...patch } : ticket,
      ),
    );
    setAllTickets((previous) =>
      previous.map((ticket) =>
        ticket.id === id ? { ...ticket, ...patch } : ticket,
      ),
    );

    try {
      const response = await fetch(`/api/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            payload,
            "Failed to update ticket. Please try again.",
          ),
        );
      }

      const updatedTicket = parseTicketResponse(payload);
      if (!updatedTicket) {
        throw new Error(
          "The server returned an unexpected response. Please try again.",
        );
      }

      const stillMatches = ticketMatchesFilters(
        updatedTicket,
        filtersAtRequest,
      );
      setTickets((previous) =>
        stillMatches
          ? previous.map((ticket) =>
              ticket.id === id ? updatedTicket : ticket,
            )
          : previous.filter((ticket) => ticket.id !== id),
      );
      setAllTickets((previous) =>
        previous.map((ticket) =>
          ticket.id === id ? updatedTicket : ticket,
        ),
      );
      setListRefreshKey((key) => key + 1);
      setSummaryRefreshKey((key) => key + 1);

      const changes: string[] = [];
      if (
        patch.status !== undefined &&
        updatedTicket.status !== previousStatus
      ) {
        changes.push(`status → ${updatedTicket.status}`);
      }
      if (
        patch.priority !== undefined &&
        updatedTicket.priority !== previousPriority
      ) {
        changes.push(`priority → ${updatedTicket.priority}`);
      }
      pushToast({
        tone: "success",
        title: "Ticket updated",
        description: `#${updatedTicket.id} “${truncateLabel(updatedTicket.title, 60)}”${
          changes.length > 0 ? ` · ${changes.join(" · ")}` : " · changes saved"
        }.`,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update ticket. Please try again.";
      setTickets((previous) =>
        previous.map((ticket) =>
          ticket.id === id
            ? {
                ...ticket,
                status: previousStatus,
                priority: previousPriority,
              }
            : ticket,
        ),
      );
      setAllTickets((previous) =>
        previous.map((ticket) =>
          ticket.id === id
            ? {
                ...ticket,
                status: previousStatus,
                priority: previousPriority,
              }
            : ticket,
        ),
      );
      pushToast({
        tone: "error",
        title: "Couldn’t update ticket",
        description: `#${id} “${truncateLabel(current.title, 60)}” was not changed. ${message}`,
      });
    } finally {
      setPendingTicketIds((previous) => {
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
    }
  }

  function handleDeleteRequest(ticket: Ticket) {
    setDeleteError(null);
    setTicketPendingDelete(ticket);
  }

  function handleCancelDelete() {
    if (isDeleting) return;
    setTicketPendingDelete(null);
    setDeleteError(null);
  }

  async function handleConfirmDelete() {
    if (!ticketPendingDelete || isDeleting) {
      return;
    }

    const target = ticketPendingDelete;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/tickets/${target.id}`, {
        method: "DELETE",
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            payload,
            "Failed to delete ticket. Please try again.",
          ),
        );
      }

      setTickets((previous) =>
        previous.filter((ticket) => ticket.id !== target.id),
      );
      setAllTickets((previous) =>
        previous.filter((ticket) => ticket.id !== target.id),
      );
      setTicketPendingDelete(null);
      setDeleteError(null);
      setListRefreshKey((key) => key + 1);
      setSummaryRefreshKey((key) => key + 1);
      pushToast({
        tone: "success",
        title: "Ticket deleted",
        description: `#${target.id} “${truncateLabel(target.title, 60)}” was removed from the queue.`,
      });
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Failed to delete ticket. Please try again.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900">
      {/* Zone 1: Top header bar */}
      <header
        data-zone="header"
        className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 w-full max-w-[1560px] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/25 sm:size-9">
              <TicketIcon
                className="size-4 sm:size-[18px]"
                strokeWidth={2.1}
                aria-hidden="true"
              />
            </div>
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="whitespace-nowrap text-sm font-semibold tracking-tight text-slate-900 sm:text-[17px]">
                TicketPilot
              </span>
              <span className="hidden text-[11px] font-medium text-slate-400 sm:block">
                Smart Ticket &amp; Issue Triage Hub
              </span>
            </div>

            <span
              className="mx-0.5 hidden h-6 w-px bg-slate-200 sm:block"
              aria-hidden="true"
            />

            <span
              title={
                hasConnectionIssue
                  ? "Connection issue — some queue data may be out of date"
                  : "Connected to the live ticket queue"
              }
              aria-label={
                hasConnectionIssue
                  ? "Connection issue — some queue data may be out of date"
                  : "Connected to the live ticket queue"
              }
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-1.5 py-1 text-[10px] font-semibold sm:gap-2 sm:px-2.5 sm:text-xs ${
                hasConnectionIssue
                  ? "border-amber-200 bg-amber-50 text-amber-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              <span className="relative flex size-2">
                {!hasConnectionIssue ? (
                  <span
                    className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60"
                    aria-hidden="true"
                  />
                ) : null}
                <span
                  className={`relative inline-flex size-2 rounded-full ${
                    hasConnectionIssue ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  aria-hidden="true"
                />
              </span>
              <span className="hidden sm:inline">
                {hasConnectionIssue ? "Sync issue" : "Live Queue"}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsNewTicketOpen(true)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-indigo-600 px-2.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-[0.98] sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm"
          >
            <Plus
              className="size-3.5 sm:size-4"
              strokeWidth={2.4}
              aria-hidden="true"
            />
            New Ticket
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1560px] flex-col gap-6 px-4 pt-6 pb-24 sm:px-6 lg:flex-row lg:items-start lg:gap-6 lg:px-8 lg:pt-7 lg:pb-7">
        {/* Zone 2: Main ticket workspace */}
        <main
          data-zone="workspace"
          className="flex min-w-0 flex-1 flex-col gap-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Ticket Workspace
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Monitor the live queue and triage incoming customer issues.
              </p>
            </div>
          </div>

          <KpiCards
            tickets={allTickets}
            loading={summaryLoading}
            hasError={Boolean(summaryError)}
          />

          {summaryError && !listError ? (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <CircleExclamationPoint
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>Couldn’t load queue totals. {summaryError}</p>
              </div>
              <button
                type="button"
                onClick={handleRetryAll}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 sm:self-auto"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : null}

          <SearchFilterBar
            searchInput={searchInput}
            onSearchChange={handleSearchChange}
            onClearSearch={handleClearSearch}
            searchPending={searchPending}
            status={statusFilter}
            onStatusChange={handleStatusChange}
            priority={priorityFilter}
            onPriorityChange={handlePriorityChange}
            category={categoryFilter}
            onCategoryChange={handleCategoryChange}
            hasActiveFilters={hasFilterInputs}
            onResetFilters={handleResetFilters}
          />

          {mutationError ? (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700 shadow-sm"
            >
              <div className="flex items-start gap-2">
                <CircleExclamationPoint
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>{mutationError}</p>
              </div>
              <button
                type="button"
                onClick={() => setMutationError(null)}
                aria-label="Dismiss error"
                className="-m-1 rounded-lg p-1 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-700"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {mutationError ? (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700 shadow-sm"
            >
              <div className="flex items-start gap-2">
                <CircleExclamationPoint
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p>{mutationError}</p>
              </div>
              <button
                type="button"
                onClick={() => setMutationError(null)}
                aria-label="Dismiss error"
                className="-m-1 rounded-lg p-1 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-700"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <TicketList
            tickets={tickets}
            totalCount={allTickets.length}
            loading={listLoading}
            error={listError}
            filtersActive={filtersActive}
            hasActiveFilterInputs={hasFilterInputs}
            pendingTicketIds={pendingTicketIds}
            onUpdate={handleUpdateTicket}
            onDeleteRequest={handleDeleteRequest}
            onRetry={handleRetryAll}
            onResetFilters={handleResetFilters}
            onNewTicket={() => setIsNewTicketOpen(true)}
          />
        </main>

        {/* Zone 3: Docked AI Triage Assistant */}
        <AiTriageAssistant />
      </div>

      {isNewTicketOpen ? (
        <NewTicketModal
          onClose={() => setIsNewTicketOpen(false)}
          onCreated={handleTicketCreated}
        />
      ) : null}

      {ticketPendingDelete ? (
        <ConfirmDeleteModal
          ticketTitle={ticketPendingDelete.title}
          customerName={ticketPendingDelete.customer_name}
          isDeleting={isDeleting}
          error={deleteError}
          onCancel={handleCancelDelete}
          onConfirm={handleConfirmDelete}
        />
      ) : null}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
