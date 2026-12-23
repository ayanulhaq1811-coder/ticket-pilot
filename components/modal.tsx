"use client";

import { useEffect, type ReactNode } from "react";

interface ModalProps {
  labelledBy: string;
  onClose: () => void;
  isBusy?: boolean;
  panelClassName?: string;
  children: ReactNode;
}

export function Modal({
  labelledBy,
  onClose,
  isBusy = false,
  panelClassName = "max-w-lg",
  children,
}: ModalProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isBusy) {
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isBusy, onClose]);

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/40 p-4 backdrop-blur-[2px] sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`animate-modal-in relative z-10 w-full rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/10 ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
