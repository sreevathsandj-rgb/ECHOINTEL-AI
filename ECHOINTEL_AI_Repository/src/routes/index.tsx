import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Play } from "lucide-react";
import { toast } from "sonner";

import { CampaignControls } from "@/components/echo/campaign-controls";
import { useCampaign } from "@/components/echo/campaign-store";
import { CreatorRanking } from "@/components/echo/creator-ranking";
import { ExplainPanel } from "@/components/echo/explain-panel";
import { KpiStrip } from "@/components/echo/kpi-strip";
import { LaunchVerdict } from "@/components/echo/launch-verdict";
import { Methodology } from "@/components/echo/methodology";
import { PlanNotice } from "@/components/echo/plan-notice";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ECHOINTEL AI — Predictive creator intelligence co-pilot" },
      {
        name: "description",
        content:
          "Reach the right audience. Catch the right trend. Choose the right content. Spend intelligently.",
      },
      { property: "og:title", content: "ECHOINTEL AI — Predictive creator intelligence co-pilot" },
      {
        property: "og:description",
        content:
          "Reach the right audience. Catch the right trend. Choose the right content. Spend intelligently.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const { reset } = useCampaign();

  return (
    <>
      <section className="rise-in grid items-center gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-success/40 bg-success/10 px-3 py-1 text-xs font-bold text-success">
            <span className="size-1.5 rounded-full bg-success motion-safe:animate-pulse" />
            Live demo · synthetic data
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.02] sm:text-6xl">
            Back the creators who’ll <em className="text-primary">still matter</em> on launch day.
          </h1>
          <p className="mt-4 text-base font-semibold text-gold-soft">
            Reach the right audience. Catch the right trend. Choose the right content. Spend
            intelligently.
          </p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            ECHOINTEL AI is a Predictive Creator Intelligence & Adaptive Campaign Spending Co-Pilot:
            it spots overlapping audiences, expiring trends and style mismatches, then splits your
            budget accordingly.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              size="lg"
              onClick={() => {
                reset();
                toast.success("Demo campaign loaded: smartphone launch, ₹10L, 14 days");
              }}
            >
              <Play />
              Load demo campaign
            </Button>
            <Methodology
              trigger={
                <Button size="lg" variant="outline">
                  <BookOpen />
                  How scoring works
                </Button>
              }
            />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            60-second tour: change the budget → switch a creator off → open TrendExpiry → export the
            plan.
          </p>
        </div>
        <LaunchVerdict />
      </section>

      <PlanNotice />
      <KpiStrip />
      <CampaignControls />
      <ExplainPanel />
      <CreatorRanking />
    </>
  );
}
