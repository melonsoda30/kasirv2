import type { ReactNode } from "react";
import { cn } from "cn";

const tones = {
  ready: "bg-ready text-ready-foreground",
  success: "bg-success text-success-foreground",
  warning: "bg-warning text-warning-foreground",
  danger: "bg-destructive-muted text-destructive",
  neutral: "bg-muted text-muted-foreground",
  login: "bg-[#1CB391] text-white",
};

export type StatusTone = keyof typeof tones;

export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
