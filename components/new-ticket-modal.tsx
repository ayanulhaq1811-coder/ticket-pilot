"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  ChevronDown,
  CircleExclamationPoint,
  LoaderCircle,
  Plus,
  X,
} from "lucide-react";

import { Modal } from "@/components/modal";
import {
  getApiErrorMessage,
  parseTicketResponse,
} from "@/lib/ticket-display";
import {
  DEFAULT_TICKET_CATEGORY,
  DEFAULT_TICKET_PRIORITY,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from "@/lib/ticket-validation";
import type {
  Ticket,
  TicketCategory,
  TicketPriority,
} from "@/types/ticket";

interface NewTicketModalProps {
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}

interface FormValues {
  title: string;
  customerName: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

type FieldName = "title" | "customerName" | "description";
type FieldErrors = Partial<Record<FieldName, string>>;

const INPUT_BASE =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-all placeholder:text-slate-400 focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const INPUT_NORMAL =
  "border-slate-200 focus:border-indigo-400 focus:ring-indigo-500/10";
const INPUT_ERROR =
  "border-rose-300 bg-rose-50/30 focus:border-rose-400 focus:ring-rose-500/10";
const SELECT_CHEVRON =
  "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400";

export function NewTicketModal({ onClose, onCreated }: NewTicketModalProps) {
  const [values, setValues] = useState<FormValues>({
    title: "",
    customerName: "",
    description: "",
    category: DEFAULT_TICKET_CATEGORY,
    priority: DEFAULT_TICKET_PRIORITY,
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const customerRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  function setField<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((previous) => ({ ...previous, [field]: value }));

    if (
      field === "title" ||
      field === "customerName" ||
      field === "description"
    ) {
      const fieldName: FieldName = field;
      setFieldErrors((previous) =>
        previous[fieldName]
          ? { ...previous, [fieldName]: undefined }
          : previous,
      );
    }

    if (submitError) {
      setSubmitError(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const errors: FieldErrors = {};
    if (!values.title.trim()) {
      errors.title = "Title is required.";
    }
    if (!values.customerName.trim()) {
      errors.customerName = "Customer name is required.";
    }
    if (!values.description.trim()) {
      errors.description = "Description is required.";
    }

    setFieldErrors(errors);

    if (errors.title || errors.customerName || errors.description) {
      setSubmitError(null);
      if (errors.title) {
        titleRef.current?.focus();
      } else if (errors.customerName) {
        customerRef.current?.focus();
      } else {
        descriptionRef.current?.focus();
      }
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: values.title.trim(),
          customer_name: values.customerName.trim(),
          description: values.description.trim(),
          category: values.category,
          priority: values.priority,
        }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(
            payload,
            "Failed to create ticket. Please try again.",
          ),
        );
      }

      const ticket = parseTicketResponse(payload);
      if (!ticket) {
        throw new Error(
          "The server returned an unexpected response. Please try again.",
        );
      }

      onCreated(ticket);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Failed to create ticket. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      labelledBy="new-ticket-title"
      onClose={onClose}
      isBusy={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Plus className="size-5" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="new-ticket-title"
                className="text-base font-semibold tracking-tight text-slate-900"
              >
                Create a new ticket
              </h2>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Add a customer issue to the live queue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close new ticket dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div>
            <label
              htmlFor="ticket-title"
              className="mb-1.5 block text-[13px] font-medium text-slate-700"
            >
              Title <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              ref={titleRef}
              id="ticket-title"
              name="title"
              type="text"
              value={values.title}
              onChange={(event) => setField("title", event.target.value)}
              placeholder="e.g. Unable to reset account password"
              required
              autoFocus
              autoComplete="off"
              aria-invalid={fieldErrors.title ? true : undefined}
              aria-describedby={
                fieldErrors.title ? "ticket-title-error" : undefined
              }
              className={`${INPUT_BASE} ${
                fieldErrors.title ? INPUT_ERROR : INPUT_NORMAL
              }`}
            />
            {fieldErrors.title ? (
              <p
                id="ticket-title-error"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
              >
                <CircleExclamationPoint
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                {fieldErrors.title}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="ticket-customer"
              className="mb-1.5 block text-[13px] font-medium text-slate-700"
            >
              Customer name <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              ref={customerRef}
              id="ticket-customer"
              name="customer_name"
              type="text"
              value={values.customerName}
              onChange={(event) =>
                setField("customerName", event.target.value)
              }
              placeholder="e.g. Jordan Lee"
              required
              autoComplete="off"
              aria-invalid={fieldErrors.customerName ? true : undefined}
              aria-describedby={
                fieldErrors.customerName
                  ? "ticket-customer-error"
                  : undefined
              }
              className={`${INPUT_BASE} ${
                fieldErrors.customerName ? INPUT_ERROR : INPUT_NORMAL
              }`}
            />
            {fieldErrors.customerName ? (
              <p
                id="ticket-customer-error"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
              >
                <CircleExclamationPoint
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                {fieldErrors.customerName}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="ticket-description"
              className="mb-1.5 block text-[13px] font-medium text-slate-700"
            >
              Description <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <textarea
              ref={descriptionRef}
              id="ticket-description"
              name="description"
              rows={4}
              value={values.description}
              onChange={(event) => setField("description", event.target.value)}
              placeholder="Describe the issue, steps to reproduce, or any useful context…"
              required
              aria-invalid={fieldErrors.description ? true : undefined}
              aria-describedby={
                fieldErrors.description
                  ? "ticket-description-error"
                  : undefined
              }
              className={`${INPUT_BASE} resize-y ${
                fieldErrors.description ? INPUT_ERROR : INPUT_NORMAL
              }`}
            />
            {fieldErrors.description ? (
              <p
                id="ticket-description-error"
                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
              >
                <CircleExclamationPoint
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                {fieldErrors.description}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ticket-category"
                className="mb-1.5 block text-[13px] font-medium text-slate-700"
              >
                Category
              </label>
              <div className="relative">
                <select
                  id="ticket-category"
                  name="category"
                  value={values.category}
                  onChange={(event) =>
                    setField(
                      "category",
                      event.target.value as TicketCategory,
                    )
                  }
                  disabled={isSubmitting}
                  className={`${INPUT_BASE} cursor-pointer appearance-none pr-9 ${INPUT_NORMAL}`}
                >
                  {TICKET_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className={SELECT_CHEVRON}
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ticket-priority"
                className="mb-1.5 block text-[13px] font-medium text-slate-700"
              >
                Priority
              </label>
              <div className="relative">
                <select
                  id="ticket-priority"
                  name="priority"
                  value={values.priority}
                  onChange={(event) =>
                    setField(
                      "priority",
                      event.target.value as TicketPriority,
                    )
                  }
                  disabled={isSubmitting}
                  className={`${INPUT_BASE} cursor-pointer appearance-none pr-9 ${INPUT_NORMAL}`}
                >
                  {TICKET_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className={SELECT_CHEVRON}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700"
            >
              <CircleExclamationPoint
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>{submitError}</p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Plus className="size-4" aria-hidden="true" />
            )}
            {isSubmitting ? "Creating ticket…" : "Create ticket"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
