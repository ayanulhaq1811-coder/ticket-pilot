"use client";

import { ChevronDown, ListFilter, LoaderCircle, Search, X } from "lucide-react";

import {
  CATEGORY_FILTER_OPTIONS,
  PRIORITY_FILTER_OPTIONS,
  STATUS_DOT_STYLES,
  STATUS_FILTER_OPTIONS,
  type CategoryFilter,
  type PriorityFilter,
  type StatusFilter,
} from "@/lib/ticket-display";

interface SearchFilterBarProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  searchPending: boolean;
  status: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  priority: PriorityFilter;
  onPriorityChange: (value: PriorityFilter) => void;
  category: CategoryFilter;
  onCategoryChange: (value: CategoryFilter) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

const SELECT_CLASSES =
  "cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-colors hover:border-slate-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10";

export function SearchFilterBar({
  searchInput,
  onSearchChange,
  onClearSearch,
  searchPending,
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  category,
  onCategoryChange,
  hasActiveFilters,
  onResetFilters,
}: SearchFilterBarProps) {
  return (
    <section
      aria-label="Search and filter tickets"
      className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4"
    >
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && searchInput) {
                event.preventDefault();
                onClearSearch();
              }
            }}
            placeholder="Search tickets by title, customer, or description…"
            aria-label="Search tickets"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-16 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
          />
          <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {searchPending ? (
              <LoaderCircle
                className="size-4 animate-spin text-indigo-500"
                aria-label="Searching"
              />
            ) : null}
            {searchInput ? (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Clear search"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {STATUS_FILTER_OPTIONS.map((option) => {
              const isActive = status === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onStatusChange(option)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                    isActive
                      ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {option !== "All" ? (
                    <span
                      className={`size-1.5 rounded-full ${STATUS_DOT_STYLES[option]}`}
                      aria-hidden="true"
                    />
                  ) : null}
                  {option}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative inline-flex items-center">
              <span className="sr-only">Filter by priority</span>
              <select
                value={priority}
                onChange={(event) =>
                  onPriorityChange(event.target.value as PriorityFilter)
                }
                className={SELECT_CLASSES}
              >
                {PRIORITY_FILTER_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option === "All" ? "All priorities" : option}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 size-3.5 text-slate-400"
                aria-hidden="true"
              />
            </label>

            <label className="relative inline-flex items-center">
              <span className="sr-only">Filter by category</span>
              <select
                value={category}
                onChange={(event) =>
                  onCategoryChange(event.target.value as CategoryFilter)
                }
                className={SELECT_CLASSES}
              >
                {CATEGORY_FILTER_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option === "All" ? "All categories" : option}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 size-3.5 text-slate-400"
                aria-hidden="true"
              />
            </label>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              >
                <ListFilter className="size-3.5" aria-hidden="true" />
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
