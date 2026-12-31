import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  CHART_TOOLTIP,
  PageHeader,
  SectionHeading,
  Stat,
  seriesColor,
} from "@/components/echo/bits";
import { CampaignControls } from "@/components/echo/campaign-controls";
import { useCampaign } from "@/components/echo/campaign-store";
import { ExportButton } from "@/components/echo/creator-ranking";
import { PlanNotice } from "@/components/echo/plan-notice";
import { Switch } from "@/components/ui/switch";
import { MODEL } from "@/lib/echo/engine";
import { formatCount, formatINR, formatINRShort } from "@/lib/echo/format";

const TITLE = "Budget Intelligence — spend allocation | ECHOINTEL AI";
const DESCRIPTION = "A transparent, capped budget split with estimated reach and engagement.";

export const Route = createFileRoute("/budget-intelligence")({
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
  component: BudgetIntelligence,
});

function BudgetIntelligence() {
  const { plan, settings, setIncluded } = useCampaign();
  const { funded, remaining } = plan;
  const unfunded = plan.rows.filter((r) => r.spend === 0);
  const share = (amount: number) =>
    settings.budget > 0 ? `${((amount / settings.budget) * 100).toFixed(1)}%` : "0%";

  const slices = [
    ...funded.map((r, i) => ({ name: r.creator.name, value: r.spend, color: seriesColor(i) })),
    ...(remaining > 0
      ? [{ name: "Unallocated", value: remaining, color: "var(--secondary)" }]
      : []),
  ];
  const outcomes = funded.map((r) => ({
    name: r.creator.name,
    "Unique reach": Math.round(r.incrementalReach),
    Engagements: Math.round(r.engagements),
  }));

  return (
    <>
      <PageHeader engine="Budget Intelligence" title="Every rupee, with a reason.">
        Money follows relevance, is trimmed for audience collisions and is capped so no single
        creator carries the launch.
      </PageHeader>
      <CampaignControls collapsible />
      <PlanNotice />

      <section
        aria-label="Budget summary"
        className="panel grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-5"
      >
        <Stat label="Budget" value={formatINR(settings.budget)} />
        <Stat label="Planned spend" value={formatINR(plan.plannedSpend)} />
        <Stat label="Remaining" value={formatINR(remaining)} />
        <Stat label="Est. unique reach" value={formatCount(plan.uniqueReach)} />
        <Stat label="Est. engagements" value={formatCount(plan.engagements)} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-5">
          <p className="eyebrow">Allocation</p>
          {slices.length ? (
            <>
              <div className="relative h-64" role="img" aria-label="Share of budget by creator">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={slices}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="64%"
                      outerRadius="92%"
                      stroke="var(--card)"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {slices.map((s) => (
                        <Cell key={s.name} fill={s.color} />
                      ))}
                    </Pie>
                    <Tooltip {...CHART_TOOLTIP} formatter={(v) => formatINR(Number(v))} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-4xl">{formatINRShort(plan.plannedSpend)}</span>
                  <span className="text-xs text-muted-foreground">
                    of {formatINRShort(settings.budget)}
                  </span>
                </div>
              </div>
              <ul className="mt-2 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
                {slices.map((s) => (
                  <li key={s.name} className="flex items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-sm border"
                      style={{ background: s.color }}
                    />
                    <span className="truncate">{s.name}</span>
                    <span className="ml-auto tabular-nums text-muted-foreground">
                      {share(s.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">Nothing is allocated.</p>
          )}
        </section>

        <section className="panel p-5">
          <p className="eyebrow">Modelled outcomes by creator</p>
          {outcomes.length ? (
            <>
              <div
                style={{ height: Math.max(256, outcomes.length * 46 + 40) }}
                role="img"
                aria-label="Estimated unique reach and engagements by creator"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={outcomes} layout="vertical" margin={{ top: 12, right: 12 }}>
                    <CartesianGrid horizontal={false} stroke="var(--border)" />
                    <XAxis
                      type="number"
                      tickFormatter={formatCount}
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      stroke="var(--muted-foreground)"
                      fontSize={11}
                      tickFormatter={(n: string) => (n.length > 15 ? `${n.slice(0, 14)}…` : n)}
                    />
                    <Tooltip {...CHART_TOOLTIP} formatter={(v) => formatCount(Number(v))} />
                    <Bar dataKey="Unique reach" fill="var(--primary)" isAnimationActive={false} />
                    <Bar dataKey="Engagements" fill="var(--success)" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-primary" /> Unique reach
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-success" /> Engagements
                </span>
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No outcomes to show.</p>
          )}
        </section>
      </div>

      <section className="space-y-4">
        <SectionHeading
          eyebrow="Allocation plan"
          title="Why each creator was chosen"
          action={<ExportButton />}
        >
          Cap: {MODEL.maxShare * 100}% of budget (or one post) and {MODEL.maxPosts} posts per
          creator. “Posts” are fee-equivalents, not a booking.
        </SectionHeading>
        {funded.length ? (
          <ul className="panel divide-y">
            {funded.map((r, i) => (
              <li key={r.creator.id} className="space-y-3 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className="mt-1.5 size-2.5 shrink-0 rounded-sm"
                      style={{ background: seriesColor(i) }}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-bold">{r.creator.name}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{r.reason}</p>
                    </div>
                  </div>
                  <Switch
                    checked
                    onCheckedChange={(checked) => setIncluded(r.creator.id, checked)}
                    aria-label={`Include ${r.creator.name}`}
                  />
                </div>
                <dl className="grid grid-cols-2 gap-2 pl-5 text-sm sm:grid-cols-5">
                  {[
                    ["Spend", formatINR(r.spend)],
                    ["Share", share(r.spend)],
                    ["Posts", `~${r.posts.toFixed(1)}`],
                    ["Unique reach", formatCount(r.incrementalReach)],
                    ["Engagements", formatCount(r.engagements)],
                  ].map(([term, value]) => (
                    <div key={term}>
                      <dt className="text-xs text-muted-foreground">{term}</dt>
                      <dd className="font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        ) : null}

        {unfunded.length ? (
          <details className="panel p-4 sm:p-5">
            <summary className="cursor-pointer font-bold">
              Not funded ({unfunded.length}) and why
            </summary>
            <ul className="mt-3 divide-y">
              {unfunded.map((r) => (
                <li key={r.creator.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{r.creator.name}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{r.reason}</p>
                  </div>
                  <Switch
                    checked={r.included}
                    onCheckedChange={(checked) => setIncluded(r.creator.id, checked)}
                    aria-label={`Include ${r.creator.name}`}
                  />
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>
    </>
  );
}
