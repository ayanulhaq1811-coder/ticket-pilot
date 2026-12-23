"use client";

import { CircleExclamationPoint, LoaderCircle, Trash } from "lucide-react";

import { Modal } from "@/components/modal";

interface ConfirmDeleteModalProps {
  ticketTitle: string;
  customerName: string;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  ticketTitle,
  customerName,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <Modal
      labelledBy="delete-ticket-title"
      onClose={onCancel}
      isBusy={isDeleting}
      panelClassName="max-w-md"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Trash className="size-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="delete-ticket-title"
              className="text-base font-semibold tracking-tight text-slate-900"
            >
              Delete this ticket?
            </h2>
            <p className="mt-1.5 break-words text-sm leading-relaxed text-slate-500">
              <span className="font-medium text-slate-700">
                &ldquo;{ticketTitle}&rdquo;
              </span>{" "}
              from{" "}
              <span className="font-medium text-slate-700">
                {customerName}
              </span>{" "}
              will be permanently removed from the queue. This action can’t be
              undone.
            </p>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-700"
          >
            <CircleExclamationPoint
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            autoFocus
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-rose-600/20 transition-colors hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isDeleting ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Trash className="size-4" aria-hidden="true" />
            )}
            {isDeleting ? "Deleting…" : "Delete ticket"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
