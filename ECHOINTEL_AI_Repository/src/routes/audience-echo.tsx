import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CHART_TOOLTIP, PageHeader, SectionHeading, Stat } from "@/components/echo/bits";
import { CampaignControls } from "@/components/echo/campaign-controls";
import { useCampaign } from "@/components/echo/campaign-store";
import { PlanNotice } from "@/components/echo/plan-notice";
import { Button } from "@/components/ui/button";
import { cosineSimilarity, overlapLevel } from "@/lib/echo/engine";
import { formatCount, pct } from "@/lib/echo/format";
import { INTERESTS, type Creator } from "@/lib/echo/types";
import { cn } from "@/lib/utils";

const TITLE = "AudienceEcho — audience overlap | ECHOINTEL AI";
const DESCRIPTION = "See which creators reach the same people and how much reach is truly new.";

export const Route = createFileRoute("/audience-echo")({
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
  component: AudienceEcho,
});

type Scope = "funded" | "selected" | "all";

const SCOPES: { id: Scope; label: string }[] = [
  { id: "funded", label: "Funded" },
  { id: "selected", label: "Selected" },
  { id: "all", label: "All creators" },
];

const levelText = { High: "text-destructive", Moderate: "text-warning", Low: "text-success" };

function AudienceEcho() {
  const { plan } = useCampaign();
  const [scope, setScope] = useState<Scope>("funded");
  const [picked, setPicked] = useState<[string, string] | null>(null);

  const rows = plan.rows.filter((r) =>
    scope === "all" ? true : scope === "selected" ? r.included : r.spend > 0,
  );
  const creators = rows.map((r) => r.creator);

  const pairs = creators
    .flatMap((a, i) =>
      creators
        .slice(i + 1)
        .map((b) => ({ a, b, similarity: cosineSimilarity(a.audience, b.audience) })),
    )
    .sort((x, y) => y.similarity - x.similarity);

  const byId = new Map(creators.map((c) => [c.id, c]));
  const chosenA = picked ? byId.get(picked[0]) : undefined;
  const chosenB = picked ? byId.get(picked[1]) : undefined;
  const pair =
    chosenA && chosenB
      ? { a: chosenA, b: chosenB, similarity: cosineSimilarity(chosenA.audience, chosenB.audience) }
      : pairs[0];

  const reachData = plan.funded.map((r) => ({
    name: r.creator.name,
    "Incremental reach": Math.round(r.incrementalReach),
    "Duplicated reach": Math.round(r.reach - r.incrementalReach),
  }));
  const duplicated = plan.grossReach - plan.uniqueReach;

  return (
    <>
      <PageHeader engine="AudienceEcho" title="Don’t pay twice for the same audience.">
        Each creator’s audience is an interest profile. The closer two profiles point, the more
        their followers collide and the less new reach the second booking buys.
      </PageHeader>
      <CampaignControls collapsible />
      <PlanNotice />

      <section className="space-y-4">
        <SectionHeading
          eyebrow="Similarity matrix"
          title="Audience collisions"
          action={
            <div role="group" aria-label="Creators shown" className="flex gap-1.5">
              {SCOPES.map((s) => (
                <Button
                  key={s.id}
                  size="sm"
                  variant={scope === s.id ? "default" : "secondary"}
                  aria-pressed={scope === s.id}
                  onClick={() => setScope(s.id)}
                >
                  {s.label}
                </Button>
              ))}
            </div>
          }
        >
          Brighter gold means more alike. Click a cell to compare that pair.
        </SectionHeading>

        {creators.length < 2 ? (
          <p className="panel p-6 text-sm text-muted-foreground">
            At least two creators are needed to compare audiences. Try “All creators”.
          </p>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <div className="panel min-w-0 overflow-x-auto p-4">
              <Heatmap
                creators={creators}
                active={pair ? [pair.a.id, pair.b.id] : null}
                onPick={setPicked}
              />
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <span>Different</span>
                <span className="h-2 w-32 rounded-full bg-linear-to-r from-secondary to-primary" />
                <span>Same audience</span>
              </div>
            </div>
            {pair ? <PairDetail a={pair.a} b={pair.b} similarity={pair.similarity} /> : null}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <SectionHeading eyebrow="Incremental reach" title="How much reach is actually new">
          Creators are counted from the largest spend down; each later one loses the share already
          reached. A modelled estimate, not measured deduplication.
        </SectionHeading>
        <div className="panel p-4 sm:p-5">
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Gross reach" value={formatCount(plan.grossReach)} />
            <Stat label="Duplicated" value={formatCount(duplicated)} />
            <Stat label="Unique reach" value={formatCount(plan.uniqueReach)} />
          </div>
          {reachData.length ? (
            <div
              className="mt-4"
              style={{ height: Math.max(220, reachData.length * 44 + 40) }}
              role="img"
              aria-label={`Estimated unique reach ${formatCount(plan.uniqueReach)} of ${formatCount(plan.grossReach)} gross, by creator`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reachData} layout="vertical" margin={{ left: 0, right: 12 }}>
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
                    width={140}
                    stroke="var(--muted-foreground)"
                    fontSize={11}
                    tickFormatter={(n: string) => (n.length > 19 ? `${n.slice(0, 18)}…` : n)}
                  />
                  <Tooltip {...CHART_TOOLTIP} formatter={(v) => formatCount(Number(v))} />
                  <Bar
                    dataKey="Incremental reach"
                    stackId="r"
                    fill="var(--primary)"
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="Duplicated reach"
                    stackId="r"
                    fill="var(--series-7)"
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No funded creators to chart.</p>
          )}
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-primary" /> Incremental
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-series-7" /> Duplicated
            </span>
          </div>
        </div>
      </section>
    </>
  );
}

function Heatmap({
  creators,
  active,
  onPick,
}: {
  creators: Creator[];
  active: [string, string] | null;
  onPick: (pair: [string, string]) => void;
}) {
  return (
    <table className="w-full border-separate border-spacing-0.5 text-xs">
      <caption className="sr-only">Audience similarity between creators, as percentages</caption>
      <thead>
        <tr>
          <td />
          {creators.map((c, i) => (
            <th
              key={c.id}
              scope="col"
              className="min-w-9 pb-1 font-bold text-muted-foreground"
              title={c.name}
            >
              {i + 1}
              <span className="sr-only">{` ${c.name}`}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {creators.map((row, i) => (
          <tr key={row.id}>
            <th scope="row" className="max-w-24 truncate pr-2 text-left font-semibold sm:max-w-40">
              <span className="mr-1 text-muted-foreground">{i + 1}</span>
              {row.name}
            </th>
            {creators.map((column) => {
              if (column.id === row.id) {
                return (
                  <td
                    key={column.id}
                    className="h-9 rounded-sm bg-secondary"
                    aria-label="Same creator"
                  />
                );
              }
              const similarity = cosineSimilarity(row.audience, column.audience);
              // Stretch 30–100% over the colour ramp so differences stay visible.
              const heat = Math.round(Math.max(0, (similarity - 0.3) / 0.7) ** 1.4 * 100);
              const selected =
                active !== null && active.includes(row.id) && active.includes(column.id);
              return (
                <td key={column.id} className="p-0">
                  <button
                    type="button"
                    onClick={() => onPick([row.id, column.id])}
                    aria-label={`${row.name} and ${column.name}: ${pct(similarity)} similar`}
                    aria-pressed={selected}
                    className={cn(
                      "h-9 w-full cursor-pointer rounded-sm font-semibold tabular-nums",
                      heat > 45 ? "text-primary-foreground" : "text-foreground",
                      selected && "ring-2 ring-foreground",
                    )}
                    style={{
                      background: `color-mix(in oklab, var(--primary) ${heat}%, var(--secondary))`,
                    }}
                  >
                    {Math.round(similarity * 100)}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PairDetail({ a, b, similarity }: { a: Creator; b: Creator; similarity: number }) {
  const level = overlapLevel(similarity);
  const shared = INTERESTS.map((name, i) => ({
    name,
    a: a.audience[i] ?? 0,
    b: b.audience[i] ?? 0,
  }))
    .sort((x, y) => y.a * y.b - x.a * x.b)
    .slice(0, 5);
  const advice = {
    High: "Book both only if you want repetition. The budget engine trims the weaker one.",
    Moderate: "Some repeat exposure. Fine for recall, less efficient for new reach.",
    Low: "Mostly different people. A good pairing for incremental reach.",
  }[level];

  return (
    <div className="panel p-5">
      <p className="eyebrow">Selected pair</p>
      <p className="mt-2 font-bold leading-snug">
        {a.name} <span className="text-muted-foreground">×</span> {b.name}
      </p>
      <p className={cn("mt-2 font-display text-5xl", levelText[level])}>{pct(similarity)}</p>
      <p className={cn("text-sm font-bold", levelText[level])}>{level} collision risk</p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{advice}</p>
      <p className="eyebrow mt-4">Strongest shared interests</p>
      <ul className="mt-2 space-y-2">
        {shared.map((s) => (
          <li
            key={s.name}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 text-xs"
          >
            <span>{s.name}</span>
            <span className="space-y-0.5" aria-label={`${pct(s.a)} and ${pct(s.b)}`}>
              <span
                className="block h-1.5 rounded-full bg-primary"
                style={{ width: `${s.a * 100}%` }}
              />
              <span
                className="block h-1.5 rounded-full bg-success"
                style={{ width: `${s.b * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        <span className="text-primary">Gold</span>: {a.name} ·{" "}
        <span className="text-success">Green</span>: {b.name}
      </p>
    </div>
  );
}
