import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  CHART_TOOLTIP,
  PageHeader,
  SectionHeading,
  StatusPill,
  seriesColor,
} from "@/components/echo/bits";
import { CampaignControls } from "@/components/echo/campaign-controls";
import { useCampaign } from "@/components/echo/campaign-store";
import { MODEL, trendRelevance } from "@/lib/echo/engine";
import type { TrendForecast } from "@/lib/echo/types";
import { cn } from "@/lib/utils";

const TITLE = "TrendExpiry — trend decay forecast | ECHOINTEL AI";
const DESCRIPTION = "A heuristic look at which trends will still be relevant on launch day.";

export const Route = createFileRoute("/trend-expiry")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrendExpiry,
});

function momentumText({ trend }: TrendForecast) {
  if (trend.peakInDays > 0) {
    return `+${Math.round(trend.momentum * 100)}%/week, peaks in ${trend.peakInDays} days`;
  }
  return "Past its peak, decaying";
}

function TrendExpiry() {
  const { plan, settings } = useCampaign();
  const [focus, setFocus] = useState<string | null>(null);
  const lastDay = Math.min(100, Math.max(45, settings.horizon + 10));

  const data = Array.from({ length: lastDay + 1 }, (_, day) => ({
    day,
    ...Object.fromEntries(
      plan.trends.map((t) => [t.trend.id, Math.round(trendRelevance(t.trend, day))]),
    ),
  }));

  const ordered = [...plan.trends].sort((a, b) => b.atLaunch - a.atLaunch);
  const colorOf = (id: string) => seriesColor(plan.trends.findIndex((t) => t.trend.id === id));
  const focused = plan.trends.find((t) => t.trend.id === focus);

  return (
    <>
      <PageHeader engine="TrendExpiry" title="Today’s hottest trend may be stale at launch.">
        A heuristic demo forecast on invented trend data, not live social listening. Rising trends
        compound until their peak, then relevance halves every half-life.
      </PageHeader>
      <CampaignControls collapsible />

      <section className="space-y-4">
        <SectionHeading eyebrow="Decay curves" title={`Relevance through day ${lastDay}`}>
          {focused
            ? `Highlighting “${focused.trend.name}”. Click its card again to show all.`
            : "Click a trend card below to highlight its line."}
        </SectionHeading>
        <div className="panel p-3 sm:p-5">
          <div
            className="h-80"
            role="img"
            aria-label={`Trend relevance over time, launch on day ${settings.horizon}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 22, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="day"
                  type="number"
                  domain={[0, lastDay]}
                  stroke="var(--muted-foreground)"
                  fontSize={11}
                />
                <YAxis domain={[0, 100]} stroke="var(--muted-foreground)" fontSize={11} />
                <Tooltip
                  {...CHART_TOOLTIP}
                  cursor={{ stroke: "var(--muted-foreground)" }}
                  labelFormatter={(day) => `Day ${day}`}
                  itemSorter={(item) => -Number(item.value)}
                />
                <ReferenceLine y={MODEL.useNowAt} stroke="var(--success)" strokeDasharray="4 4" />
                <ReferenceLine
                  y={MODEL.monitorAt}
                  stroke="var(--destructive)"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  x={settings.horizon}
                  stroke="var(--primary)"
                  strokeWidth={2}
                  label={{
                    value: `Launch · day ${settings.horizon}`,
                    position: "top",
                    fill: "var(--primary)",
                    fontSize: 11,
                  }}
                />
                {plan.trends.map((t) => (
                  <Line
                    key={t.trend.id}
                    dataKey={t.trend.id}
                    name={t.trend.name}
                    type="monotone"
                    stroke={colorOf(t.trend.id)}
                    strokeWidth={focus === t.trend.id ? 3.5 : 1.75}
                    strokeOpacity={focus && focus !== t.trend.id ? 0.15 : 1}
                    {...(t.status === "avoid" ? { strokeDasharray: "6 3" } : {})}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Above the green line: use now ({MODEL.useNowAt}+). Below the red line: avoid (under{" "}
            {MODEL.monitorAt}). Dashed curves are “Avoid” at launch.
          </p>
        </div>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ordered.map((t) => {
          const users = plan.rows.filter((r) => r.creator.trendId === t.trend.id);
          const active = focus === t.trend.id;
          return (
            <li key={t.trend.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => setFocus(active ? null : t.trend.id)}
                className={cn(
                  "panel flex h-full w-full cursor-pointer flex-col p-4 text-left transition-colors hover:border-primary/40",
                  active && "border-primary",
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="flex min-w-0 items-start gap-2">
                    <span
                      className="mt-1.5 size-2.5 shrink-0 rounded-full"
                      style={{ background: colorOf(t.trend.id) }}
                    />
                    <span className="font-bold leading-snug">{t.trend.name}</span>
                  </span>
                  <StatusPill status={t.status} />
                </span>
                <span className="mt-3 flex items-baseline gap-2 font-display text-4xl tabular-nums">
                  {Math.round(t.trend.current)}
                  <span className="text-xl text-muted-foreground">→</span>
                  <span className="text-primary">{Math.round(t.atLaunch)}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  today → projected on day {settings.horizon}
                </span>
                <span className="mt-3 text-xs">{momentumText(t)}</span>
                <span className="text-xs text-muted-foreground">
                  Half-life {t.trend.halfLifeDays} days
                </span>
                <span className="mt-2 text-xs text-muted-foreground">
                  {users.length
                    ? `Used by ${users.map((u) => u.creator.name).join(", ")}`
                    : "No loaded creator uses it"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
