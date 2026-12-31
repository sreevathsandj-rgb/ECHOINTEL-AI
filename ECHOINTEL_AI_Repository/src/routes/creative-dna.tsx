import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { CHART_TOOLTIP, PageHeader, SectionHeading } from "@/components/echo/bits";
import { CampaignControls } from "@/components/echo/campaign-controls";
import { useCampaign } from "@/components/echo/campaign-store";
import { Button } from "@/components/ui/button";
import { SEGMENTS, STYLES } from "@/lib/echo/data";
import { cosineSimilarity } from "@/lib/echo/engine";
import { pct } from "@/lib/echo/format";
import { STYLE_DIMENSIONS, type StyleId } from "@/lib/echo/types";
import { cn } from "@/lib/utils";

const TITLE = "CreativeDNA — style fit | ECHOINTEL AI";
const DESCRIPTION = "Compare your campaign style with each creator’s content and audience taste.";

export const Route = createFileRoute("/creative-dna")({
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
  component: CreativeDna,
});

function CreativeDna() {
  const { plan, settings, update } = useCampaign();
  const [picked, setPicked] = useState<string | null>(null);

  const ranked = [...plan.rows].sort((a, b) => b.creativeFit - a.creativeFit);
  const row = ranked.find((r) => r.creator.id === picked) ?? ranked[0];
  const style = STYLES[settings.style];
  const segment = SEGMENTS[settings.segment];

  const radar = STYLE_DIMENSIONS.map((dimension, i) => ({
    dimension,
    campaign: Math.round((style.vector[i] ?? 0) * 100),
    audience: Math.round((segment.stylePreference[i] ?? 0) * 100),
    creator: Math.round((row?.creator.style[i] ?? 0) * 100),
  }));

  const campaignMatch = row ? cosineSimilarity(row.creator.style, style.vector) : 0;
  const audienceMatch = row ? cosineSimilarity(row.creator.style, segment.stylePreference) : 0;
  // The campaign trait the creator covers least.
  const gap = [...radar].sort((a, b) => b.campaign - b.creator - (a.campaign - a.creator))[0];

  return (
    <>
      <PageHeader engine="CreativeDNA" title="The right face, telling it the right way.">
        Your campaign style is compared with each creator’s content mix (60%) and with what your
        audience segment is assumed to enjoy (40%).
      </PageHeader>
      <CampaignControls collapsible />

      <div role="group" aria-label="Try a creative style" className="flex flex-wrap gap-1.5">
        {(Object.keys(STYLES) as StyleId[]).map((id) => (
          <Button
            key={id}
            size="sm"
            variant={settings.style === id ? "default" : "secondary"}
            aria-pressed={settings.style === id}
            onClick={() => update({ style: id })}
          >
            {STYLES[id].label}
          </Button>
        ))}
      </div>

      {!row ? (
        <p className="panel p-6 text-sm text-muted-foreground">No creators loaded to compare.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section className="space-y-4">
            <SectionHeading eyebrow="Style fingerprint" title={row.creator.name}>
              {row.creator.platform} · {row.creator.niche}
            </SectionHeading>
            <div className="panel p-4 sm:p-5">
              <div
                className="h-80"
                role="img"
                aria-label={`Style radar: campaign, audience taste and ${row.creator.name}`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radar} outerRadius="72%">
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis
                      dataKey="dimension"
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                      name="Audience taste"
                      dataKey="audience"
                      stroke="var(--series-3)"
                      fill="var(--series-3)"
                      fillOpacity={0.12}
                      isAnimationActive={false}
                    />
                    <Radar
                      name="Campaign style"
                      dataKey="campaign"
                      stroke="var(--primary)"
                      fill="var(--primary)"
                      fillOpacity={0.18}
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                    <Radar
                      name="Creator"
                      dataKey="creator"
                      stroke="var(--success)"
                      fill="var(--success)"
                      fillOpacity={0.18}
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                    <Tooltip {...CHART_TOOLTIP} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-primary" /> Campaign style
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-series-3" /> Audience taste
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-success" /> Creator
                </span>
              </div>
              <div className="mt-5 border-t pt-4">
                <p className="font-display text-4xl text-primary">
                  {Math.round(row.creativeFit)}
                  <span className="ml-2 font-sans text-sm text-muted-foreground">
                    fit out of 100
                  </span>
                </p>
                <p className="mt-2 text-sm leading-relaxed">
                  {pct(campaignMatch)} match with “{style.label}” (60% weight) and{" "}
                  {pct(audienceMatch)} match with the taste of {segment.label} (40% weight).
                  {gap && gap.campaign - gap.creator > 20
                    ? ` Biggest gap: ${gap.dimension.toLowerCase()} content, so brief this creator on it.`
                    : " Their usual content already covers what this style needs."}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <SectionHeading eyebrow="Leaderboard" title="Creative fit">
              Select a creator to compare.
            </SectionHeading>
            <ol className="panel p-2">
              {ranked.map((r) => {
                const active = r.creator.id === row.creator.id;
                return (
                  <li key={r.creator.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPicked(r.creator.id)}
                      className={cn(
                        "grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_5rem_2rem] items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent",
                        active && "bg-accent",
                      )}
                    >
                      <span className="truncate font-semibold">
                        {r.creator.name}
                        {r.spend > 0 ? (
                          <span className="ml-2 text-xs text-success">Funded</span>
                        ) : null}
                      </span>
                      <span
                        className="h-1.5 overflow-hidden rounded-full bg-secondary"
                        aria-hidden="true"
                      >
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${r.creativeFit}%` }}
                        />
                      </span>
                      <span className="text-right font-bold tabular-nums">
                        {Math.round(r.creativeFit)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      )}
    </>
  );
}
