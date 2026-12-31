import { TrendingDown } from "lucide-react";

import { formatCount, formatINRShort } from "@/lib/echo/format";
import { seriesColor } from "./bits";
import { useCampaign } from "./campaign-store";

/** The plan in one glance: where the money goes and which hype to ignore. */
export function LaunchVerdict() {
  const { plan, settings } = useCampaign();
  const top = plan.funded.slice(0, 4);
  const rest = plan.funded.slice(4);
  const trap = [...plan.trends]
    .filter((t) => t.status === "avoid")
    .sort((a, b) => b.trend.current - a.trend.current)[0];

  return (
    <aside aria-label="Launch verdict" className="panel border-primary/25 p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <p className="eyebrow text-primary">Launch verdict · day {settings.horizon}</p>
        <p className="text-xs text-muted-foreground">Modelled</p>
      </div>
      <p className="mt-2 font-display text-3xl leading-tight">
        {plan.funded.length ? (
          <>
            {formatINRShort(plan.plannedSpend)} across {plan.funded.length} creator
            {plan.funded.length > 1 ? "s" : ""},{" "}
            <em className="text-primary">{formatCount(plan.uniqueReach)} reach</em>
          </>
        ) : (
          "No funded plan yet"
        )}
      </p>
      <ol className="mt-4 space-y-3">
        {top.map((row, i) => (
          <li key={row.creator.id}>
            <div className="flex justify-between gap-3 text-sm">
              <span className="truncate font-semibold">{row.creator.name}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {formatINRShort(row.spend)}
              </span>
            </div>
            <div
              className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{
                  width: `${(row.spend / (top[0]?.spend || 1)) * 100}%`,
                  background: seriesColor(i),
                }}
              />
            </div>
          </li>
        ))}
      </ol>
      {rest.length ? (
        <p className="mt-3 text-xs text-muted-foreground">
          + {rest.length} more sharing {formatINRShort(rest.reduce((s, r) => s + r.spend, 0))}
        </p>
      ) : null}
      {trap ? (
        <p className="mt-4 flex gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs leading-relaxed">
          <TrendingDown className="size-4 shrink-0 text-destructive" aria-hidden="true" />
          <span>
            <strong>Hype trap:</strong> “{trap.trend.name}” scores {Math.round(trap.trend.current)}{" "}
            today but {Math.round(trap.atLaunch)} by launch.
          </span>
        </p>
      ) : null}
    </aside>
  );
}
