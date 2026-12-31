import { Link } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { HONESTY_LINE } from "./bits";
import { useCampaign } from "./campaign-store";
import { DataDialog } from "./data-dialog";
import { Methodology } from "./methodology";
import { Wordmark } from "./wordmark";

const NAV = [
  { to: "/", label: "Overview" },
  { to: "/audience-echo", label: "AudienceEcho" },
  { to: "/trend-expiry", label: "TrendExpiry" },
  { to: "/creative-dna", label: "CreativeDNA" },
  { to: "/budget-intelligence", label: "Budget Intelligence" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const { reset, creators } = useCampaign();
  const imported = creators.filter((c) => c.source === "imported").length;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <Link to="/" aria-label="ECHOINTEL AI home">
              <Wordmark />
            </Link>
            <div className="flex flex-wrap items-center gap-1.5">
              <Methodology />
              <DataDialog />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  reset();
                  toast.success("Demo campaign restored");
                }}
              >
                <RotateCcw />
                <span className="sr-only sm:not-sr-only">Reset demo</span>
              </Button>
            </div>
          </div>
          <nav aria-label="Main" className="-mx-1 flex gap-1 overflow-x-auto">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: true }}
                className="whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "!border-primary !text-foreground" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main
        id="main"
        className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8"
      >
        {children}
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
          <p>
            {HONESTY_LINE}
            {imported ? ` • ${imported} imported row(s), unverified` : ""}
          </p>
          <p>
            ECHOINTEL AI · Predictive Creator Intelligence & Adaptive Campaign Spending Co-Pilot
          </p>
        </div>
      </footer>
    </div>
  );
}
