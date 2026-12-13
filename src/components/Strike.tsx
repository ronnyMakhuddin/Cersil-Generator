"use client";

import type { ReactNode } from "react";

/**
 * Wraps the <sakuga-strike> custom element. It is a real button inside, so it works by keyboard,
 * and it stays a plain button if the effects script has not loaded yet.
 */
export function Strike({
  children, onClick, variant = "generate", disabled, busy, block, className, title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "generate" | "save" | "quiet";
  disabled?: boolean;
  busy?: boolean;
  block?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <sakuga-strike
      variant={variant}
      disabled={disabled || undefined}
      busy={busy || undefined}
      block={block || undefined}
      className={className}
      title={title}
      onClick={() => { if (!disabled && !busy) onClick?.(); }}
    >
      {children}
    </sakuga-strike>
  );
}
