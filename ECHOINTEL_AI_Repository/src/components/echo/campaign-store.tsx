import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { DEMO_SETTINGS, SEED_CREATORS, TRENDS } from "@/lib/echo/data";
import { buildPlan } from "@/lib/echo/engine";
import type { CampaignSettings, Creator, Plan } from "@/lib/echo/types";

interface CampaignState {
  settings: CampaignSettings;
  update: (patch: Partial<CampaignSettings>) => void;
  creators: Creator[];
  importCreators: (list: Creator[], mode: "add" | "replace") => void;
  setIncluded: (id: string, included: boolean) => void;
  clearOverrides: () => void;
  overrideCount: number;
  reset: () => void;
  plan: Plan;
}

const CampaignContext = createContext<CampaignState | null>(null);

// Held in memory on purpose: a reload returns the demo to its known starting point.
export function CampaignProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<CampaignSettings>(DEMO_SETTINGS);
  const [creators, setCreators] = useState<Creator[]>(SEED_CREATORS);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const plan = useMemo(
    () => buildPlan(settings, creators, TRENDS, overrides),
    [settings, creators, overrides],
  );

  const value: CampaignState = {
    settings,
    creators,
    plan,
    overrideCount: Object.keys(overrides).length,
    update: (patch) => setSettings((current) => ({ ...current, ...patch })),
    setIncluded: (id, included) => setOverrides((current) => ({ ...current, [id]: included })),
    clearOverrides: () => setOverrides({}),
    importCreators: (list, mode) => {
      setCreators((current) => {
        if (mode === "replace") return list;
        const key = (c: Creator) => `${c.name.toLowerCase()}|${c.platform}`;
        const incoming = new Set(list.map(key));
        const incomingIds = new Set(list.map((c) => c.id));
        // A re-imported creator replaces the earlier row.
        return [...current.filter((c) => !incoming.has(key(c)) && !incomingIds.has(c.id)), ...list];
      });
      setOverrides({});
    },
    reset: () => {
      setSettings(DEMO_SETTINGS);
      setCreators(SEED_CREATORS);
      setOverrides({});
    },
  };

  return <CampaignContext.Provider value={value}>{children}</CampaignContext.Provider>;
}

export function useCampaign() {
  const context = useContext(CampaignContext);
  if (!context) throw new Error("useCampaign must be used inside CampaignProvider");
  return context;
}
