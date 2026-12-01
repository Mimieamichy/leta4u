"use client";

import React, { useEffect, useRef } from "react";
import { Lock, ShieldCheck, X } from "lucide-react";

interface PrivacyDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyDialog({ open, onClose }: PrivacyDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2E2B1A]/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#F0E5DB] text-[#474329] shadow-2xl border border-[#474329]/10 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#474329]/8 text-[#474329]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="privacy-dialog-title"
                className="font-serif text-2xl leading-tight text-[#474329]"
              >
                Privacy &amp; Access
              </h2>
              <p className="text-xs text-[#6E694C]">
                How leta4u protects your journals
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close privacy information"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#6E694C] hover:bg-[#474329]/8 hover:text-[#474329] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-6 space-y-3.5 text-sm leading-relaxed text-[#595438]">
          <li className="flex gap-3">
            <Lock
              className="h-4 w-4 mt-1 shrink-0 text-[#474329]"
              aria-hidden="true"
            />
            <span>
              Only authorised journal members can read journal entries through
              the application.
            </span>
          </li>
          <li className="flex gap-3">
            <Lock
              className="h-4 w-4 mt-1 shrink-0 text-[#474329]"
              aria-hidden="true"
            />
            <span>
              A private journal is accessible only to its owner.
            </span>
          </li>
          <li className="flex gap-3">
            <Lock
              className="h-4 w-4 mt-1 shrink-0 text-[#474329]"
              aria-hidden="true"
            />
            <span>
              Sharing one journal does not share the owner&apos;s other
              journals.
            </span>
          </li>
          <li className="flex gap-3">
            <Lock
              className="h-4 w-4 mt-1 shrink-0 text-[#474329]"
              aria-hidden="true"
            />
            <span>
              When cloud storage is connected, the project administrator may be
              able to access stored content. leta4u does not claim to provide
              end-to-end encryption.
            </span>
          </li>
        </ul>

        <div className="mt-6 rounded-xl bg-[#E6D9CC] border border-[#474329]/10 p-3.5 text-xs text-[#595438] leading-relaxed">
          <strong className="font-semibold text-[#474329]">
            Demo Preview Mode:
          </strong>{" "}
          You are currently exploring leta4u with local demo data stored in
          this browser only. No cloud account or real email invitations are
          active yet.
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-full bg-[#474329] text-[#F0E5DB] text-sm font-medium hover:bg-[#383520] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#474329]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
