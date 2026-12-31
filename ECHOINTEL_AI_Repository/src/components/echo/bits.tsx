import { Info } from "lucide-react";
import type { ReactNode } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { TrendStatus } from "@/lib/echo/types";
import { cn } from "@/lib/utils";

export const HONESTY_LINE = "Demo estimates • synthetic creator data • heuristic scoring";

export function HonestyLine({ className }: { className?: string }) {
  return <p className={cn("text-xs text-muted-foreground", className)}>{HONESTY_LINE}</p>;
}

/** A popover rather than a hover tooltip, so it also works on touch screens. */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`About ${label}`}
        className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-primary"
      >
        <Info className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent className="w-64 text-xs font-normal normal-case leading-relaxed tracking-normal">
        {children}
      </PopoverContent>
    </Popover>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-1 font-display text-3xl leading-tight">{title}</h2>
        {children ? (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{children}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  engine,
  title,
  children,
}: {
  engine: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rise-in">
      <p className="eyebrow text-primary">{engine}</p>
      <h1 className="mt-2 font-display text-4xl leading-[1.05] sm:text-5xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        {children}
      </p>
      <HonestyLine className="mt-2" />
    </div>
  );
}

export function FitBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_2rem] items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        <span
          className="block h-full rounded-full bg-primary transition-[width] duration-500"
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </span>
      <span className="text-right font-semibold tabular-nums">{Math.round(value)}</span>
    </div>
  );
}

const STATUS = {
  use: { label: "Use now", className: "border-success/40 bg-success/10 text-success" },
  monitor: { label: "Monitor", className: "border-warning/40 bg-warning/10 text-warning" },
  avoid: { label: "Avoid", className: "border-destructive/40 bg-destructive/10 text-destructive" },
} satisfies Record<TrendStatus, { label: string; className: string }>;

export function StatusPill({ status }: { status: TrendStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wider",
        STATUS[status].className,
      )}
    >
      {STATUS[status].label}
    </span>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="eyebrow">{label}</p>
      <p className="mt-1 truncate text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

export const SERIES = Array.from({ length: 8 }, (_, i) => `var(--series-${i + 1})`);
export const seriesColor = (index: number) => SERIES[index % SERIES.length] ?? "var(--primary)";

export const CHART_TOOLTIP = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    fontSize: 12,
    color: "var(--foreground)",
  },
  itemStyle: { color: "var(--foreground)" },
  labelStyle: { color: "var(--muted-foreground)" },
  cursor: { fill: "var(--accent)", opacity: 0.4 },
} as const;
