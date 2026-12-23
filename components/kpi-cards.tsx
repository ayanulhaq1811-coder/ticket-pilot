import {
  Activity,
  Inbox,
  Tickets,
  TriangleExclamationPoint,
  type LucideIcon,
} from "lucide-react";

import type { Ticket } from "@/types/ticket";

interface KpiCardsProps {
  tickets: Ticket[];
  loading: boolean;
  hasError: boolean;
}

interface KpiCardConfig {
  label: string;
  value: number | null;
  hint: string;
  icon: LucideIcon;
  iconClassName: string;
}

export function KpiCards({ tickets, loading, hasError }: KpiCardsProps) {
  const total = tickets.length;
  const open = tickets.filter((ticket) => ticket.status === "Open").length;
  const inProgress = tickets.filter(
    (ticket) => ticket.status === "In Progress",
  ).length;
  const highPriority = tickets.filter(
    (ticket) => ticket.priority === "High" || ticket.priority === "Urgent",
  ).length;

  const showValue = !loading && !(hasError && tickets.length === 0);

  const cards: KpiCardConfig[] = [
    {
      label: "Total Tickets",
      value: total,
      hint: "All tickets in the queue",
      icon: Tickets,
      iconClassName: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Open",
      value: open,
      hint: "Waiting for triage",
      icon: Inbox,
      iconClassName: "bg-blue-50 text-blue-600",
    },
    {
      label: "In Progress",
      value: inProgress,
      hint: "Actively being handled",
      icon: Activity,
      iconClassName: "bg-amber-50 text-amber-600",
    },
    {
      label: "Urgent / High Priority",
      value: highPriority,
      hint: "Needs immediate attention",
      icon: TriangleExclamationPoint,
      iconClassName: "bg-rose-50 text-rose-600",
    },
  ];

  return (
    <section
      aria-label="Queue overview"
      className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-md hover:shadow-slate-200/60 sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12px] font-medium leading-snug text-slate-500 sm:text-[13px]">
                {card.label}
              </p>
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${card.iconClassName}`}
              >
                <Icon className="size-4" strokeWidth={2.1} aria-hidden="true" />
              </span>
            </div>

            <div className="mt-2.5">
              {loading ? (
                <span
                  className="block h-8 w-14 animate-pulse rounded-lg bg-slate-100"
                  aria-hidden="true"
                />
              ) : showValue ? (
                <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-[28px] sm:leading-8">
                  {card.value}
                </p>
              ) : (
                <p
                  className="text-2xl font-semibold tracking-tight text-slate-300 sm:text-[28px] sm:leading-8"
                  aria-label="Unavailable"
                >
                  —
                </p>
              )}
            </div>

            <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">
              {card.hint}
            </p>
          </div>
        );
      })}
    </section>
  );
}
