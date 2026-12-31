import type { ReactNode } from "react";

import { overlapLevel } from "@/lib/echo/engine";
import { formatCount, formatINRShort, pct } from "@/lib/echo/format";
import { cn } from "@/lib/utils";
import { HonestyLine, InfoTip } from "./bits";
import { useCampaign } from "./campaign-store";

function Kpi({
  label,
  value,
  note,
  tip,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  tip: ReactNode;
  tone?: string;
}) {
  return (
    <li className="panel min-w-0 p-4">
      <div className="flex items-start justify-between gap-1">
        <p className="eyebrow leading-snug">{label}</p>
        <InfoTip label={label}>{tip}</InfoTip>
      </div>
      <p
        data-testid={`kpi-${label.toLowerCase().replace(/\s+/g, "-")}`}
        className={cn("mt-2 truncate font-display text-4xl leading-none tabular-nums", tone)}
      >
        {value}
      </p>
      <p className="mt-2 text-xs leading-snug text-muted-foreground">{note}</p>
    </li>
  );
}

export function KpiStrip() {
  const { plan, settings } = useCampaign();
  const risk = plan.overlapRisk;
  const level = risk === null ? null : overlapLevel(risk);
  const fresh = plan.freshness;

  return (
    <section aria-label="Modelled campaign estimates">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi
          label="Recommended creators"
          value={String(plan.funded.length)}
          note={`of ${plan.rows.length} profiles screened`}
          tip="Creators that pass your relevance threshold (or that you switched on) and receive budget."
        />
        <Kpi
          label="Planned spend"
          value={formatINRShort(plan.plannedSpend)}
          note={`${formatINRShort(plan.remaining)} unallocated`}
          tip="Always at or below your budget. Each creator is capped at 30% of budget and 4 posts."
        />
        <Kpi
          label="Estimated reach"
          value={formatCount(plan.uniqueReach)}
          note={`Modelled, overlap-adjusted. Gross ${formatCount(plan.grossReach)}`}
          tip="Modelled demo estimate from followers, view rate and spend, minus a duplicate-audience share."
        />
        <Kpi
          label="Projected engagement"
          value={formatCount(plan.engagements)}
          note="Modelled interactions"
          tip="Modelled demo estimate: unique reach × engagement rate × a creative-fit multiplier."
        />
        <Kpi
          label="Overlap risk"
          value={level ?? "—"}
          {...(level === "High"
            ? { tone: "text-destructive" }
            : level === "Moderate"
              ? { tone: "text-warning" }
              : level
                ? { tone: "text-success" }
                : {})}
          note={risk === null ? "No funded creators" : `${pct(risk)} avg. audience similarity`}
          tip="Spend-weighted cosine similarity between funded creators’ audiences. 55%+ is moderate, 75%+ high."
        />
        <Kpi
          label="Trend freshness"
          value={fresh === null ? "—" : `${Math.round(fresh)}`}
          {...(fresh !== null && fresh >= 65 ? { tone: "text-success" } : {})}
          note={`Out of 100, on day ${settings.horizon}`}
          tip="Spend-weighted trend relevance projected to launch day. A heuristic, not live social listening."
        />
      </ul>
      <HonestyLine className="mt-2" />
    </section>
  );
}
