import { Download, RotateCcw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { downloadCsv, planToCsv } from "@/lib/echo/csv";
import { formatCount, formatINR } from "@/lib/echo/format";
import type { CreatorResult } from "@/lib/echo/types";
import { cn } from "@/lib/utils";
import { FitBar, SectionHeading } from "./bits";
import { useCampaign } from "./campaign-store";

export function ExportButton() {
  const { plan, settings } = useCampaign();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={plan.rows.length === 0}
      onClick={() => {
        const slug = settings.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        downloadCsv(`echointel-${slug || "campaign"}.csv`, planToCsv(plan));
      }}
    >
      <Download />
      Export CSV
    </Button>
  );
}

function Row({ row }: { row: CreatorResult }) {
  const { setIncluded, plan } = useCampaign();
  const { creator } = row;
  const trend = plan.trends.find((t) => t.trend.id === creator.trendId);
  const funded = row.spend > 0;

  return (
    <li
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 border-t p-4 sm:px-5 lg:grid-cols-[2rem_minmax(0,1.25fr)_minmax(0,1.3fr)_minmax(0,0.8fr)_3rem] lg:items-center",
        funded && "bg-primary/[0.035]",
      )}
    >
      <span className="hidden font-display text-2xl text-muted-foreground lg:block">
        {row.rank}
      </span>

      <div className="min-w-0">
        <p className="truncate font-bold">
          <span className="mr-1.5 text-muted-foreground lg:hidden">{row.rank}.</span>
          {creator.name}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {creator.platform} · {creator.niche}
          {creator.source === "imported" ? " · Imported" : " · Synthetic"}
        </p>
        <p className="mt-1 text-xs tabular-nums">
          <span className="font-semibold">{formatCount(creator.followers)}</span>
          <span className="text-muted-foreground"> followers · </span>
          <span className="font-semibold">{creator.engagementRate.toFixed(1)}%</span>
          <span className="text-muted-foreground"> engagement</span>
        </p>
      </div>

      <div className="col-start-2 row-start-1 self-start justify-self-end lg:col-start-5 lg:self-center">
        <Switch
          checked={row.included}
          onCheckedChange={(checked) => setIncluded(creator.id, checked)}
          aria-label={`Include ${creator.name}`}
        />
      </div>

      <div className="col-span-2 space-y-1 lg:col-span-1 lg:col-start-3 lg:row-start-1">
        <FitBar label="Audience" value={row.audienceFit} />
        <FitBar label="Trend" value={row.trendScore} />
        <FitBar label="Creative" value={row.creativeFit} />
      </div>

      <div className="col-span-2 flex items-baseline justify-between gap-3 lg:col-span-1 lg:col-start-4 lg:row-start-1 lg:block lg:text-right">
        <p
          data-testid="suggested-spend"
          className={cn(
            "text-lg font-bold tabular-nums",
            funded ? "text-primary" : "text-muted-foreground",
          )}
        >
          {formatINR(row.spend)}
        </p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {funded ? `~${formatCount(row.reach)} est. reach` : "No est. reach"}
        </p>
        <p className="text-xs font-semibold tabular-nums">Score {Math.round(row.relevance)}</p>
      </div>

      <p className="col-span-2 text-xs leading-relaxed text-muted-foreground lg:col-span-3 lg:col-start-2">
        {row.reason}
        {trend ? <span className="sr-only">{` Trend: ${trend.trend.name}.`}</span> : null}
      </p>
    </li>
  );
}

const PREVIEW = 8;

export function CreatorRanking() {
  const { plan, overrideCount, clearOverrides } = useCampaign();
  const [all, setAll] = useState(false);
  const rows = all ? plan.rows : plan.rows.slice(0, PREVIEW);

  return (
    <section className="space-y-4">
      <SectionHeading
        eyebrow="Recommendations"
        title="Ranked creators"
        action={
          <div className="flex flex-wrap gap-2">
            {overrideCount > 0 ? (
              <Button variant="ghost" size="sm" onClick={clearOverrides}>
                <RotateCcw />
                Undo manual picks
              </Button>
            ) : null}
            <ExportButton />
          </div>
        }
      >
        Ranked by relevance. Use the switch to include or exclude anyone; the budget re-splits
        immediately.
      </SectionHeading>

      <div className="panel overflow-hidden">
        <div className="eyebrow hidden grid-cols-[2rem_minmax(0,1.25fr)_minmax(0,1.3fr)_minmax(0,0.8fr)_3rem] gap-x-4 px-5 py-3 lg:grid">
          <span>#</span>
          <span>Creator</span>
          <span>Fit out of 100</span>
          <span className="text-right">Suggested spend</span>
          <span>Use</span>
        </div>
        {plan.rows.length === 0 ? (
          <p className="border-t p-6 text-sm text-muted-foreground">
            No creators loaded. Use “Creator data” to import a CSV or restore the demo set.
          </p>
        ) : (
          <ol>
            {rows.map((row) => (
              <Row key={row.creator.id} row={row} />
            ))}
          </ol>
        )}
        {plan.rows.length > PREVIEW ? (
          <div className="border-t p-3 text-center">
            <Button variant="ghost" size="sm" onClick={() => setAll(!all)}>
              {all ? "Show fewer" : `Show all ${plan.rows.length} creators`}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
