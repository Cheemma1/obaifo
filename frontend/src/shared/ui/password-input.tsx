"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useI18n } from "@/i18n/provider";
import { cn } from "../lib/cn";
import { Input } from "./primitives";

/** Eye open: the password is hidden and can be shown. Eye struck: it is showing. */
function EyeIcon({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5 shrink-0", className)} fill="none" aria-hidden>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      {!open && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />}
    </svg>
  );
}

export function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={cn("pr-12", className)} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? t.auth.hidePassword : t.auth.showPassword}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-char-soft transition-colors hover:text-char focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-char"
      >
        <EyeIcon open={!shown} />
      </button>
    </div>
  );
}
