const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const formatINR = (value: number) => `₹${inr.format(Math.round(value))}`;

const trim = (value: number, digits: number) => value.toFixed(digits).replace(/\.?0+$/, "");

/** Indian short scale: K, L (lakh), Cr (crore). */
export function formatINRShort(value: number) {
  if (value >= 1e7) return `₹${trim(value / 1e7, 2)}Cr`;
  if (value >= 1e5) return `₹${trim(value / 1e5, 2)}L`;
  if (value >= 1e3) return `₹${trim(value / 1e3, 1)}K`;
  return `₹${Math.round(value)}`;
}

export function formatCount(value: number) {
  if (value >= 1e6) return `${trim(value / 1e6, 2)}M`;
  if (value >= 1e3) return `${trim(value / 1e3, 1)}K`;
  return `${Math.round(value)}`;
}

export const pct = (fraction: number) => `${Math.round(fraction * 100)}%`;
