import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/echo/format";
import { useCampaign } from "./campaign-store";

/** Explains why nothing is funded and offers the one-click fix. Renders nothing otherwise. */
export function PlanNotice() {
  const { plan, settings, update, clearOverrides } = useCampaign();
  if (plan.funded.length > 0) return null;

  const included = plan.rows.filter((r) => r.included);
  const best = Math.round(plan.rows[0]?.relevance ?? 0);
  const cheapest = included.length
    ? Math.min(...included.map((r) => r.creator.ratePerPost))
    : plan.cheapestRate;

  let title = "No allocation yet";
  let body = "Adjust the campaign settings to build a plan.";
  let action: { label: string; run: () => void } | null = null;

  if (settings.budget <= 0) {
    title = "Add a campaign budget";
    body = "Enter an amount in rupees to see how it would be split.";
    action = { label: "Use ₹10,00,000", run: () => update({ budget: 1_000_000 }) };
  } else if (included.length === 0 && plan.rows.some((r) => r.meetsThreshold)) {
    title = "No creators are selected";
    body = "Every eligible creator has been switched off.";
    action = { label: "Restore recommended selection", run: clearOverrides };
  } else if (included.length === 0) {
    title = `No creator reaches relevance ${settings.threshold}`;
    body = `The strongest match for this brief scores ${best}. Lower the threshold or change the audience or style.`;
    action = { label: `Lower threshold to ${best}`, run: () => update({ threshold: best }) };
  } else if (cheapest !== null && settings.budget < cheapest) {
    title = "Budget is below one post fee";
    body = `The lowest fee among selected creators is ${formatINR(cheapest)}.`;
    action = {
      label: `Set budget to ${formatINR(cheapest)}`,
      run: () => update({ budget: cheapest }),
    };
  }

  return (
    <div
      role="status"
      className="panel flex flex-col items-start gap-3 border-warning/40 p-5 sm:flex-row sm:items-center"
    >
      <AlertTriangle className="size-5 shrink-0 text-warning" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
      {action ? (
        <Button size="sm" onClick={action.run}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
