"use client";

import React, { useEffect, useRef } from "react";
import { LogOut, X } from "lucide-react";

interface SignOutConfirmModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function SignOutConfirmModal({
  open,
  onConfirm,
  onCancel,
}: SignOutConfirmModalProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signout-dialog-title"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2B1A]/70 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border border-[#474329]/15 bg-[#F0E5DB] text-[#474329] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FC75B4]/25 text-[#474329]">
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="signout-dialog-title"
              className="font-serif text-2xl text-[#474329]"
            >
              Sign out of leta4u?
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close sign out confirmation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8 hover:text-[#474329]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm text-[#595438] leading-relaxed">
          You will need to sign back in to view your private and shared
          journals.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-full border border-[#474329]/20 bg-white px-5 text-sm font-medium text-[#474329] hover:bg-[#E6D9CC] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] rounded-full bg-[#FC75B4] px-5 text-sm font-semibold text-[#2E2B1A] hover:bg-[#f55fa5] transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
